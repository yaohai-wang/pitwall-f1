// One small, idempotent stage per Queue delivery. No AI imports or credentials.
import {startPreparation,prepareRace,finishPreparation,type PrepareState} from './prepare-incremental';
import {cleanupStep} from './retention';
import {createHash} from 'node:crypto';
import {simulateBatch,prepareBacktest,simulateBacktest,finishBacktest,combineBacktests,MODEL_VERSION,SIMULATIONS} from './live/model';
import type {PreparedModel,BacktestModel} from './live/model';
import type {LiveData,Prediction,PredictionRow,Race} from './live/types';
import rules from '../data/rules/2026.json';
import {database,seed,seedManifest} from './storage';
import {currentManifest} from './public-data';
import {newHashState,updateHash,finishHash,type HashState} from './sha256-state';
export const FORECAST_BATCH=2,BACKTEST_BATCH=64,DAILY_MESSAGE_LIMIT=1500;
const HASH_CHUNK=8192;
export interface PipelineTask {run:string;stage:string;index?:number;offset?:number;chunk?:number;started:string;daily?:boolean}
const id=(t:PipelineTask)=>[t.run,t.stage,t.index??0,t.offset??0,t.chunk??0].join(':');
const sha=(s:string|Uint8Array)=>createHash('sha256').update(s).digest('hex');
const json=(x:unknown)=>JSON.stringify(x);
// Small immutable model reuse reduces per-delivery JSON allocations. D1 remains authoritative after isolate eviction.
const modelCache=new Map<string,unknown>();
const cacheable=(key:string)=>key==='model'||key==='bt-model'||key==='compact';
const get=async<T>(run:string,key:string):Promise<T>=>{const cacheKey=run+':'+key;if(cacheable(key)&&modelCache.has(cacheKey))return modelCache.get(cacheKey) as T;const r=await database().prepare('SELECT body FROM pipeline_artifacts WHERE run_id=? AND key=?').bind(run,key).first<{body:string}>();if(!r)throw Error('missing_stage_'+key);const result=JSON.parse(r.body) as T;if(cacheable(key)){if(modelCache.size>=4)modelCache.delete(modelCache.keys().next().value!);modelCache.set(cacheKey,result);}return result;};
const put=async(run:string,key:string,value:unknown)=>{modelCache.delete(run+':'+key);return database().prepare('INSERT INTO pipeline_artifacts(run_id,key,body) VALUES(?,?,?) ON CONFLICT(run_id,key) DO UPDATE SET body=excluded.body').bind(run,key,json(value)).run();};
const many=async<T>(run:string,prefix:string):Promise<T[]>=>{const rows=await database().prepare('SELECT body FROM pipeline_artifacts WHERE run_id=? AND key LIKE ? ORDER BY key').bind(run,prefix+'%').all<{body:string}>();return rows.results.map(r=>JSON.parse(r.body) as T);};
async function live<T>(key:string):Promise<T>{const m=await currentManifest(),hash=m.manifest[key];if(hash===(seedManifest as Record<string,string>)[key])return seed[key] as T;const r=await database().prepare('SELECT body FROM data_blobs WHERE hash=?').bind(hash).first<{body:string}>();if(!r)throw Error('missing_live_data');return JSON.parse(r.body) as T;}
export async function enqueue(task:PipelineTask,queue:Queue){
 const day=new Date().toISOString().slice(0,10),limit=await database().prepare('INSERT INTO pipeline_daily(day,messages) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET messages=messages+1 WHERE messages<? RETURNING messages').bind(day,DAILY_MESSAGE_LIMIT).first();
 if(!limit)throw Error('free_queue_daily_cap');await queue.send(task);
}
async function fetchSource(url:string,headers:Record<string,string>={}){const u=new URL(url);if(u.protocol!=='https:'||!['api.jolpi.ca','www.formula1.com','www.fia.com'].includes(u.hostname))throw Error('source_not_allowed');const r=await fetch(u,{signal:AbortSignal.timeout(u.hostname==='www.fia.com'?60000:20000),headers:{...headers,'User-Agent':'PitwallIntelligence/0.3 (public source collector)'}});if(!r.ok)throw Error('source_http_'+r.status);return r;}
const endpoints=['driverStandings/','constructorStandings/','','results/','sprint/','qualifying/'];
const keys=['drivers','constructors','schedule','races','sprints','qualifying'];
const resultKeys=['','','','Results','SprintResults','QualifyingResults'];
const next=(t:PipelineTask,stage:string,extra:Partial<PipelineTask>={}):PipelineTask=>({...t,stage,index:0,offset:0,chunk:0,...extra});
async function boundedHash(t:PipelineTask,key:string,stripFetchedAt=false){
 const offset=t.offset??0,body=stripFetchedAt?"json_remove(body,'$.fetchedAt')":'body';
 const row=await database().prepare(`SELECT substr(${body},?,?) AS chunk,length(${body}) AS length FROM pipeline_artifacts WHERE run_id=? AND key=?`).bind(offset+1,HASH_CHUNK,t.run,key).first<{chunk:string;length:number}>();if(!row)throw Error('missing_hash_source');
 const state=offset?await get<HashState>(t.run,`hash:${t.stage}:${offset}`):newHashState();updateHash(state,new TextEncoder().encode(row.chunk));
 if(offset+HASH_CHUNK<row.length){await put(t.run,`hash:${t.stage}:${offset+HASH_CHUNK}`,state);return {following:{...t,offset:offset+HASH_CHUNK},hash:null};}
 return {following:null,hash:finishHash(state)};
}
async function blob(run:string,key:string,value:unknown){const body=json(value),hash=sha(body);if(new TextEncoder().encode(body).length>1500000)throw Error('dataset_too_large');await database().prepare('INSERT OR IGNORE INTO data_blobs(hash,body,created_at) VALUES(?,?,?)').bind(hash,body,new Date().toISOString()).run();await put(run,'blob:'+key,hash);}
async function publishArtifacts(t:PipelineTask,expectedSnapshot?:string,allowedKeys?:string[]){
 const current=await currentManifest();if(expectedSnapshot&&current.manifest['snapshot.json']!==expectedSnapshot)throw Error('source_revision_conflict');
 const rows=await database().prepare("SELECT key,body FROM pipeline_artifacts WHERE run_id=? AND key LIKE 'blob:%'").bind(t.run).all<{key:string;body:string}>();const manifest={...current.manifest};for(const r of rows.results)if(!allowedKeys||allowedKeys.includes(r.key.slice(5)))manifest[r.key.slice(5)]=JSON.parse(r.body);
 const version=sha(json(manifest));if(version===current.version)return;
 const now=new Date().toISOString();const r=await database().batch([database().prepare('INSERT OR IGNORE INTO publications(version,manifest,reviewer,created_at) VALUES(?,?,?,?)').bind(version,json(manifest),'Free source pipeline; no AI or editorial approval',now),database().prepare('INSERT INTO live_pointer(id,version) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version WHERE live_pointer.version=?').bind('live',version,current.version)]);if(r[1].meta.changes!==1)throw Error('publication_conflict');
}
export async function pipelineStep(t:PipelineTask):Promise<PipelineTask|null>{switch(t.stage){case 'cleanup':return pipelineStep_cleanup(t);case 'start':return pipelineStep_start(t);case 'race-fetch':return pipelineStep_race_fetch(t);case 'race-assemble':return pipelineStep_race_assemble(t);case 'data':return pipelineStep_data(t);case 'compact':return pipelineStep_compact(t);case 'validate':return pipelineStep_validate(t);case 'data-compare':return pipelineStep_data_compare(t);case 'data-hash':return pipelineStep_data_hash(t);case 'prepare':return pipelineStep_prepare(t);case 'prepare-race':return pipelineStep_prepare_race(t);case 'simulate':return pipelineStep_simulate(t);case 'backtest-prepare':return pipelineStep_backtest_prepare(t);case 'backtest-sim':return pipelineStep_backtest_sim(t);case 'backtest-finish':return pipelineStep_backtest_finish(t);case 'row':return pipelineStep_row(t);case 'prediction':return pipelineStep_prediction(t);case 'snapshot':return pipelineStep_snapshot(t);case 'snapshot-hash':return pipelineStep_snapshot_hash(t);case 'history':return pipelineStep_history(t);case 'status':return pipelineStep_status(t);case 'publish':return pipelineStep_publish(t);default:return editorialStep(t);}}
async function pipelineStep_cleanup(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;return await cleanupStep(i)?next(t,'cleanup',{index:i+1}):null;
}
async function pipelineStep_start(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;const m=await currentManifest();await put(t.run,'base',{version:m.version,snapshot:m.manifest['snapshot.json']});return next(t,'race-fetch');
}
async function pipelineStep_race_fetch(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const data=(await(await fetchSource(`https://api.jolpi.ca/ergast/f1/2026/${endpoints[i]}?limit=100&offset=${offset}&format=json`)).json() as {MRData:{series:string;total:string;StandingsTable?:{season:string};RaceTable:{season:string;Races:Race[]}} }).MRData;
  if(data?.series!=='f1'||!Number.isFinite(Number(data.total))||Number(data.total)>10000)throw Error('source_schema');
  const season=data.StandingsTable?.season??data.RaceTable?.season;if(season!=='2026')throw Error('season_mismatch');
  await put(t.run,`page:${i}:${String(offset).padStart(5,'0')}`,data);
  const count=i<2?Number(data.total):(data.RaceTable.Races as Race[]).reduce((n,r)=>n+(resultKeys[i]?(r as unknown as Record<string,unknown[]>)[resultKeys[i]].length:1),0);
  if(offset+count<Number(data.total)){if(!count)throw Error('empty_pagination');return {...t,offset:offset+count};}
  return next(t,'race-assemble',{index:i});
 
}
async function pipelineStep_race_assemble(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const prefix=`page:${i}:%`,field=resultKeys[i];let sql:string;
  if(i<2)sql=`SELECT json_object('round',json_extract(body,'$.StandingsTable.StandingsLists[0].round'),'season','2026','entries',json_extract(body,'$.StandingsTable.StandingsLists[0].${i===0?'DriverStandings':'ConstructorStandings'}')) FROM pipeline_artifacts WHERE run_id=? AND key LIKE ? LIMIT 1`;
  else if(!field)sql=`SELECT json_group_array(json(value)) FROM (SELECT r.value FROM pipeline_artifacts p,json_each(p.body,'$.RaceTable.Races') r WHERE p.run_id=? AND p.key LIKE ? ORDER BY CAST(json_extract(r.value,'$.round') AS INTEGER))`;
  else sql=`WITH races AS (SELECT r.value FROM pipeline_artifacts p,json_each(p.body,'$.RaceTable.Races') r WHERE p.run_id=? AND p.key LIKE ?), grouped AS (SELECT json_extract(value,'$.round') AS round,value FROM races GROUP BY round), merged AS (SELECT json_set(g.value,'$.${field}',json((SELECT json_group_array(json(result.value)) FROM races r,json_each(r.value,'$.${field}') result WHERE json_extract(r.value,'$.round')=g.round))) AS value FROM grouped g ORDER BY CAST(g.round AS INTEGER)) SELECT json_group_array(json(value)) FROM merged`;
  await database().prepare(`INSERT OR REPLACE INTO pipeline_artifacts(run_id,key,body) SELECT ?,?,(${sql})`).bind(t.run,keys[i],t.run,prefix).run();
  return i<5?next(t,'race-fetch',{index:i+1}):next(t,'data');
 
}
async function pipelineStep_data(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  // JSON assembly stays in D1; this invocation does not decode/re-encode a season.
  const part=(key:string,field?:string)=>`(SELECT ${field?`json_extract(body,'$${field.startsWith('[')?'':'.'}${field}')`:'json(body)'} FROM pipeline_artifacts WHERE run_id=? AND key='${key}')`;
  const sql=`json_object('season',2026,'round',CAST(${part('drivers','round')} AS INTEGER),'fetchedAt',?,'asOf',${part('races','[#-1].date')}||'T'||COALESCE(${part('races','[#-1].time')},'00:00:00Z'),'sourceId','jolpica-2026-r'||${part('drivers','round')},'sourceUrls',json(?),'drivers',${part('drivers','entries')},'constructors',${part('constructors','entries')},'schedule',${part('schedule')},'races',${part('races')},'sprints',${part('sprints')},'qualifying',${part('qualifying')})`;
  await database().prepare(`INSERT OR REPLACE INTO pipeline_artifacts(run_id,key,body) SELECT ?,'data',${sql}`).bind(t.run,t.run,t.started,t.run,t.run,t.run,json(endpoints.map(p=>'https://api.jolpi.ca/ergast/f1/2026/'+p)),t.run,t.run,t.run,t.run,t.run,t.run).run();
  return next(t,'compact');
 
}
async function pipelineStep_compact(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  // Keep every field needed by the statistical model, without repeated biographies/circuits.
  const results=(field:string)=>`(SELECT json_group_array(json_object('round',json_extract(r.value,'$.round'),'${field}',json((SELECT json_group_array(json_object('position',json_extract(x.value,'$.position'),'positionText',json_extract(x.value,'$.positionText'),'points',json_extract(x.value,'$.points'),'status',json_extract(x.value,'$.status'),'Driver',json_object('driverId',json_extract(x.value,'$.Driver.driverId')),'Constructor',json_object('constructorId',json_extract(x.value,'$.Constructor.constructorId')))) FROM json_each(r.value,'$.${field}') x)))) FROM json_each(a.body,'$.${field==='Results'?'races':field==='SprintResults'?'sprints':'qualifying'}') r)`;
  const sql=`json_object('season',2026,'round',json_extract(a.body,'$.round'),'fetchedAt',json_extract(a.body,'$.fetchedAt'),'asOf',json_extract(a.body,'$.asOf'),'sourceId',json_extract(a.body,'$.sourceId'),'sourceUrls',json_extract(a.body,'$.sourceUrls'),'drivers',json_extract(a.body,'$.drivers'),'constructors',json_extract(a.body,'$.constructors'),'schedule',json_extract(a.body,'$.schedule'),'races',json(${results('Results')}),'sprints',json(${results('SprintResults')}),'qualifying',json(${results('QualifyingResults')}))`;
  await database().prepare(`INSERT OR REPLACE INTO pipeline_artifacts(run_id,key,body) SELECT ?,'compact',${sql} FROM pipeline_artifacts a WHERE a.run_id=? AND a.key='data'`).bind(t.run,t.run).run();return next(t,'validate');
 
}
async function pipelineStep_validate(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const data=await get<LiveData>(t.run,'compact'),standing=await get<{round:string}>(t.run,'constructors');
  if(String(data.round)!==standing.round||Number(data.races.at(-1)?.round)!==data.round||data.sprints.some(r=>Number(r.round)>data.round))throw Error('inconsistent_cutoff');validateSeason(data);
  return next(t,'data-compare');
 
}
async function pipelineStep_data_compare(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  // Compare canonical source JSON inside D1 before spending Queue deliveries on
  // hashing an unchanged season. A model/count change still recomputes it.
  const row=await database().prepare("SELECT json_remove(a.body,'$.fetchedAt')=json_remove(json_extract(b.body,'$.data'),'$.fetchedAt') AS unchanged,json_extract(b.body,'$.prediction.modelVersion') AS model,json_extract(b.body,'$.prediction.simulations') AS simulations FROM pipeline_artifacts a,live_pointer l JOIN publications p ON p.version=l.version JOIN data_blobs b ON b.hash=json_extract(p.manifest,'$.\"snapshot.json\"') WHERE a.run_id=? AND a.key='data' AND l.id='live'").bind(t.run).first<{unchanged:number;model:string;simulations:number}>();
  if(row?.unchanged&&row.model===MODEL_VERSION&&row.simulations===SIMULATIONS)return t.daily?next(t,'news-index'):null;
  return next(t,'data-hash');
 
}
async function pipelineStep_data_hash(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const result=await boundedHash(t,'data',true);if(result.following)return result.following;const hash=result.hash;
  const row=await database().prepare("SELECT json_extract(body,'$.round') AS round FROM pipeline_artifacts WHERE run_id=? AND key='data'").bind(t.run).first<{round:number}>();if(!row)throw Error('missing_data');const old=await database().prepare("SELECT json_extract(b.body,'$.hash') AS hash,json_extract(b.body,'$.prediction.modelVersion') AS model,json_extract(b.body,'$.prediction.simulations') AS simulations FROM live_pointer l JOIN publications p ON p.version=l.version JOIN data_blobs b ON b.hash=json_extract(p.manifest,'$.\"snapshot.json\"') WHERE l.id='live'").first<{hash:string;model:string;simulations:number}>();
  if(old?.hash===hash&&old.model===MODEL_VERSION&&old.simulations===SIMULATIONS)return t.daily?next(t,'news-index'):null;
  await put(t.run,'meta',{hash,round:row.round});return next(t,'prepare');
 
}
async function pipelineStep_prepare(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const row=await database().prepare("SELECT json_set(body,'$.races',json_array(json_extract(body,'$.races[#-1]')),'$.qualifying',json('[]')) AS data,(SELECT json_group_array(json_extract(value,'$.round')) FROM json_each(a.body,'$.races')) AS rounds,(SELECT MAX(CAST(json_extract(x.value,'$.position') AS INTEGER)) FROM json_each(a.body,'$.races') r,json_each(r.value,'$.Results') x) AS stride FROM pipeline_artifacts a WHERE run_id=? AND key='compact'").bind(t.run).first<{data:string;rounds:string;stride:number}>();if(!row)throw Error('missing_compact');
  const data=JSON.parse(row.data) as LiveData;await put(t.run,'prepare:0',startPreparation(data,JSON.parse(row.rounds),Math.max(row.stride,data.races[0].Results!.length)));return next(t,'prepare-race');
 
}
async function pipelineStep_prepare_race(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const row=await database().prepare("SELECT (SELECT body FROM pipeline_artifacts WHERE run_id=? AND key=?) AS state,json_extract(a.body,?) AS race,(SELECT q.value FROM json_each(a.body,'$.qualifying') q WHERE json_extract(q.value,'$.round')=json_extract(a.body,?) LIMIT 1) AS qualifying FROM pipeline_artifacts a WHERE run_id=? AND key='compact'").bind(t.run,'prepare:'+i,`$.races[${i}]`,`$.races[${i}].round`,t.run).first<{state:string;race:string;qualifying:string|null}>();if(!row)throw Error('missing_preparation');
  const state=prepareRace(JSON.parse(row.state) as PrepareState,JSON.parse(row.race),row.qualifying?JSON.parse(row.qualifying):null,i);
  if(i+1<state.count){await put(t.run,'prepare:'+(i+1),state);return {...t,index:i+1};}await put(t.run,'model',finishPreparation(state));return next(t,'simulate');
 
}
async function pipelineStep_simulate(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;const model=await get<PreparedModel>(t.run,'model');await put(t.run,'sim:'+String(offset).padStart(5,'0'),simulateBatch(model,Math.min(FORECAST_BATCH,SIMULATIONS-offset),20261013,offset));return offset+FORECAST_BATCH<SIMULATIONS?{...t,offset:offset+FORECAST_BATCH}:next(t,'backtest-prepare',{index:5});
}
async function pipelineStep_backtest_prepare(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const data=await get<LiveData>(t.run,'compact');if(i>=data.races.length)return next(t,'row');
  const hash=sha(json({version:MODEL_VERSION,seed:20261013,races:data.races.slice(0,i+1)})),cached=await database().prepare('SELECT body FROM backtest_cache WHERE hash=?').bind(hash).first<{body:string}>();
  if(cached){await put(t.run,'backtest:'+String(i).padStart(3,'0'),JSON.parse(cached.body));return {...t,index:i+1};}
  const model=prepareBacktest(data.races,i);if(!model)return {...t,index:i+1};await put(t.run,'bt-model',{model,hash});return next(t,'backtest-sim',{index:i});
 
}
async function pipelineStep_backtest_sim(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;const {model}=await get<{model:BacktestModel}>(t.run,'bt-model');await put(t.run,`bt:${i}:`+String(offset).padStart(5,'0'),simulateBacktest(model,Math.min(BACKTEST_BATCH,2000-offset),20261013,offset));return offset+BACKTEST_BATCH<2000?{...t,offset:offset+BACKTEST_BATCH}:next(t,'backtest-finish',{index:i});
}
async function pipelineStep_backtest_finish(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const {model,hash}=await get<{model:BacktestModel;hash:string}>(t.run,'bt-model');
  const merged=await database().prepare("WITH batches AS (SELECT json_extract(body,'$.offset') AS offset,json_extract(body,'$.count') AS n,json_extract(body,'$.wins') AS wins FROM pipeline_artifacts WHERE run_id=? AND key LIKE ?), ranges AS (SELECT offset,n,COALESCE(SUM(n) OVER (ORDER BY offset ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS expected FROM batches), wins AS (SELECT CAST(x.key AS INTEGER) AS idx,SUM(x.value) AS n FROM batches b,json_each(b.wins) x GROUP BY x.key ORDER BY idx) SELECT (SELECT SUM(n) FROM batches) AS n,(SELECT COUNT(*) FROM ranges WHERE offset<>expected) AS invalid,(SELECT json_group_array(n) FROM wins) AS wins").bind(t.run,`bt:${i}:%`).first<{n:number;invalid:number;wins:string}>();
  if(!merged||merged.n!==2000||merged.invalid)throw Error('Incomplete backtest');
  const result=finishBacktest(model,[{offset:0,count:merged.n,wins:JSON.parse(merged.wins)}]);await database().prepare('INSERT OR IGNORE INTO backtest_cache(hash,body,created_at) VALUES(?,?,?)').bind(hash,json(result),t.started).run();await put(t.run,'backtest:'+String(i).padStart(3,'0'),result);return next(t,'backtest-prepare',{index:i+1});
 
}
async function pipelineStep_row(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const model=await get<PreparedModel>(t.run,'model'),isTeam=i>=model.drivers.length,index=isTeam?i-model.drivers.length:i,kind=isTeam?'teams':'drivers',winsKey=isTeam?'teamWins':'driverWins';
  // Aggregate in D1 so a smaller simulation batch does not create hundreds
  // of decoded rows and transient arrays in the publishing invocation.
  const stats=await database().prepare(`WITH batches AS (SELECT json_extract(body,?) AS samples,json_extract(body,?) AS wins,json_extract(body,'$.count') AS n FROM pipeline_artifacts WHERE run_id=? AND key LIKE 'sim:%'), points AS (SELECT CAST(x.value AS REAL) AS p FROM batches b,json_each(b.samples) x) SELECT SUM(wins) AS wins,SUM(n) AS n,(SELECT AVG(p) FROM points) AS mean,(SELECT p FROM points ORDER BY p LIMIT 1 OFFSET ${Math.floor(SIMULATIONS*.05)}) AS low,(SELECT p FROM points ORDER BY p LIMIT 1 OFFSET ${Math.floor(SIMULATIONS*.95)}) AS high FROM batches`).bind(`$.${kind}[${index}]`,`$.${winsKey}[${index}]`,t.run).first<{wins:number;n:number;mean:number;low:number;high:number}>();
  if(stats?.n!==SIMULATIONS)throw Error('incomplete_simulations');
  const probability=stats.wins/SIMULATIONS,entry=(isTeam?model.teams:model.drivers)[index];
  const row:PredictionRow={...entry,probability:probability*100,samplingError:Math.sqrt(probability*(1-probability)/SIMULATIONS)*100,mean:stats.mean,interval:[stats.low,stats.high]};
  await put(t.run,'row:'+String(i).padStart(3,'0'),row);return i+1<model.drivers.length+model.teams.length?{...t,index:i+1}:next(t,'prediction');
 
}
async function pipelineStep_prediction(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const [model,rows,cuts]=await Promise.all([get<PreparedModel>(t.run,'model'),many<PredictionRow>(t.run,'row:'),many<Prediction['backtest']>(t.run,'backtest:')]);
  const unresolved=await database().prepare("SELECT SUM(json_extract(body,'$.unresolvedDrivers')) AS drivers,SUM(json_extract(body,'$.unresolvedTeams')) AS teams FROM pipeline_artifacts WHERE run_id=? AND key LIKE 'sim:%'").bind(t.run).first<{drivers:number;teams:number}>();
  const prediction:Prediction={modelVersion:MODEL_VERSION,ruleVersion:rules.ruleVersion,seed:20261013,simulations:SIMULATIONS,asOf:model.asOf,generatedAt:t.started,sourceId:model.sourceId,remainingRaces:model.remainingRaces,remainingSprints:model.remainingSprints,drivers:rows.slice(0,model.drivers.length),constructors:rows.slice(model.drivers.length),unresolvedDrivers:(unresolved?.drivers??0)/SIMULATIONS*100,unresolvedConstructors:(unresolved?.teams??0)/SIMULATIONS*100,backtest:combineBacktests(cuts),status:model.events.length?'experimental':'complete'};
  await put(t.run,'prediction',prediction);return next(t,'snapshot');
 
}
async function pipelineStep_snapshot(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  await database().prepare(`INSERT OR REPLACE INTO pipeline_artifacts(run_id,key,body) SELECT ?,'snapshot-body',json_object('schemaVersion',1,'data',json((SELECT body FROM pipeline_artifacts WHERE run_id=? AND key='data')),'prediction',json((SELECT body FROM pipeline_artifacts WHERE run_id=? AND key='prediction')),'hash',json_extract((SELECT body FROM pipeline_artifacts WHERE run_id=? AND key='meta'),'$.hash'))`).bind(t.run,t.run,t.run,t.run).run();return next(t,'snapshot-hash');
 
}
async function pipelineStep_snapshot_hash(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const result=await boundedHash(t,'snapshot-body');if(result.following)return result.following;const hash=result.hash;
  await database().batch([database().prepare("INSERT OR IGNORE INTO data_blobs(hash,body,created_at) SELECT ?,body,? FROM pipeline_artifacts WHERE run_id=? AND key='snapshot-body'").bind(hash,t.started,t.run),database().prepare("INSERT OR REPLACE INTO pipeline_artifacts(run_id,key,body) VALUES(?,'blob:snapshot.json',?)").bind(t.run,json(hash))]);return next(t,'history');
 
}
async function pipelineStep_history(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;const [prediction,meta,history]=await Promise.all([get<Prediction>(t.run,'prediction'),get<{hash:string;round:number}>(t.run,'meta'),live<{hash:string;season:number;round:number;prediction:Prediction}[]>('history.json')]);const item={hash:meta.hash,season:2026,round:meta.round,prediction};await blob(t.run,'history.json',[item,...history.filter(x=>x.hash!==item.hash||x.prediction.modelVersion!==prediction.modelVersion)].slice(0,10));return next(t,'status');
}
async function pipelineStep_status(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;await blob(t.run,'status.json',{lastAttempt:t.started,lastSuccess:t.started,error:null});return next(t,'publish');
}
async function pipelineStep_publish(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;const base=await get<{snapshot:string}>(t.run,'base');await publishArtifacts(t,base.snapshot);return t.daily?next(t,'news-index'):null;
}
function validateSeason(data:LiveData){
 if(!data.drivers.length||!data.constructors.length||!data.schedule.length||new Set(data.drivers.map(d=>d.Driver.driverId)).size!==data.drivers.length)throw Error('incomplete_season');
 if(Date.parse(data.asOf)>Date.now())throw Error('future_result');
 for(const race of data.races){if(!race.Results?.length||new Set(race.Results.map(r=>r.Driver.driverId)).size!==race.Results.length)throw Error('duplicate_results');for(const r of race.Results)if(!Number.isFinite(Number(r.position))||!Number.isFinite(Number(r.points)))throw Error('invalid_result');}
 if(data.drivers.some(d=>!Number.isFinite(Number(d.points))||Number(d.points)<0)||data.schedule.some(r=>!Number.isFinite(Date.parse(r.date))))throw Error('invalid_data');
}
// Editorial discovery is implemented as one source page or PDF per stage.
import {editorialStep} from './pipeline-editorial';
export {get as stageGet,put as stagePut,live as liveFile,blob as stageBlob,publishArtifacts,many as stageMany,fetchSource,next as nextTask,sha as sourceHash};
export async function runPipelineTask(task:PipelineTask,queue:Queue){
 const now=Date.now(),claim=await database().prepare("INSERT INTO pipeline_tasks(id,run_id,state,lease,created_at) VALUES(?,?,'running',?,?) ON CONFLICT(id) DO UPDATE SET state='running',lease=excluded.lease WHERE pipeline_tasks.state<>'done' AND pipeline_tasks.lease<? RETURNING id").bind(id(task),task.run,now+55000,task.started,now).first();
 if(!claim){const r=await database().prepare('SELECT state FROM pipeline_tasks WHERE id=?').bind(id(task)).first<{state:string}>();if(r?.state==='done')return;throw Error('task_busy');}
 try{const following=await pipelineStep(task);if(following)await enqueue(following,queue);await database().prepare("UPDATE pipeline_tasks SET state='done',lease=0,error=NULL WHERE id=?").bind(id(task)).run();console.log(json({job:'free-pipeline',stage:task.stage,index:task.index??0,offset:task.offset??0,state:'complete',run:task.run}));}
 catch(error){await database().prepare("UPDATE pipeline_tasks SET state='failed',lease=0,error=? WHERE id=?").bind(error instanceof Error?error.message:'stage_failed',id(task)).run();throw error;}
}
