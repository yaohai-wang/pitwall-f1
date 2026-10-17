// Collector logic ported from the existing reviewed source adapters. No external AI calls.
import {createHash} from 'node:crypto';
import {predict} from './live/model.ts';
const ROOT=new URL('https://internal.invalid/');
const key=url=>String(url).replace(ROOT.href+'data/live/','');
export async function collect(kind,initial){
 const files=new Map(Object.entries(structuredClone(initial)).map(([k,v])=>[k,JSON.stringify(v)]));
 const touched=new Set();
 const mkdir=async()=>{};
 const readFile=async url=>{const k=key(url);if(!files.has(k))throw Object.assign(Error('missing'),{code:'ENOENT'});return files.get(k);};
 const writeFile=async(url,body)=>{const k=key(url);if(k.startsWith('upgrade-sources/'))return;files.set(k,body);touched.add(k);};
 const rename=async(from,to)=>{files.set(key(to),files.get(key(from)));touched.delete(key(from));files.delete(key(from));touched.add(key(to));};
 const syncWorkersAI=async()=>({state:'reviewed-cache-only'});
 const log={log(){},error(){}};
 if(kind==='races'){
const season=Number(process.env.F1_SEASON||2026);
if(season!==2026)throw Error('This model supports the verified 2026 points rules only.');
const base=`https://api.jolpi.ca/ergast/f1/${season}/`;
const dir=new URL('data/live/',ROOT);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(path,offset=0){const url=`${base}${path}?limit=100&offset=${offset}&format=json`;const response=await fetch(url,{headers:{'User-Agent':'PitwallIntelligence/0.2 (public site collector)'},signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error(`Source HTTP ${response.status}`);const body=await response.json();const data=body.MRData;if(data?.series!=='f1'||!Number.isFinite(Number(data.total)))throw Error('Invalid source schema');await pause(550);return data;}
async function racePages(path,key){const map=new Map();let offset=0,total=Infinity;while(offset<total){const p=await request(path,offset);if(p.RaceTable?.season!==String(season))throw Error('Season mismatch');total=Number(p.total);if(total>10000)throw Error('Unexpected pagination size');const batch=p.RaceTable.Races;if(!Array.isArray(batch))throw Error('Missing race collection');for(const r of batch){const existing=map.get(r.round);if(existing&&key)existing[key].push(...r[key]);else map.set(r.round,r);}if(!key)offset+=batch.length;else offset+=batch.reduce((n,r)=>n+r[key].length,0);if(offset<total&&batch.length===0)throw Error('Incomplete pagination');}return [...map.values()].sort((a,b)=>Number(a.round)-Number(b.round));}
function validate(data){if(!data.drivers.length||!data.constructors.length||!data.races.length||!data.schedule.length)throw Error('Incomplete season');if(new Set(data.drivers.map(d=>d.Driver.driverId)).size!==data.drivers.length)throw Error('Duplicate drivers');for(const race of data.races){if(!race.Results?.length||new Set(race.Results.map(r=>r.Driver.driverId)).size!==race.Results.length)throw Error('Duplicate/incomplete result');for(const r of race.Results){if(!Number.isFinite(Number(r.points))||!Number.isFinite(Number(r.position)))throw Error('Invalid result number');}}if(Number(data.races.at(-1).round)!==data.round)throw Error('Standings/result cutoff mismatch');const last=data.races.at(-1);if(new Date(last.date+'T'+(last.time||'00:00:00Z')).getTime()>Date.now())throw Error('Future result rejected');for(const d of data.drivers){if(!Number.isFinite(Number(d.points))||Number(d.points)<0)throw Error('Invalid standing');}if(data.schedule.some(r=>!Number.isFinite(Date.parse(r.date))))throw Error('Invalid schedule');}
async function sync(){await mkdir(dir,{recursive:true});const ds=await request('driverStandings/'),cs=await request('constructorStandings/');const dl=ds.StandingsTable?.StandingsLists?.[0],cl=cs.StandingsTable?.StandingsLists?.[0];if(!dl||!cl||dl.season!==String(season)||cl.season!==String(season)||dl.round!==cl.round)throw Error('Inconsistent standings snapshots');const schedule=await racePages('',null),races=await racePages('results/','Results'),sprints=await racePages('sprint/','SprintResults');const round=Number(dl.round);if(sprints.some(r=>Number(r.round)>round))throw Error('Mid-round standings not yet consistent; retaining previous snapshot.');const last=races.at(-1),fetchedAt=new Date().toISOString();const data={season,round,fetchedAt,asOf:last.date+'T'+(last.time||'00:00:00Z'),sourceId:`jolpica-${season}-r${round}`,sourceUrls:['driverStandings/','constructorStandings/','results/','sprint/',''].map(p=>base+p),schedule,races,sprints,drivers:dl.DriverStandings,constructors:cl.ConstructorStandings};validate(data);const hash=createHash('sha256').update(JSON.stringify({...data,fetchedAt:null})).digest('hex');let previous;try{previous=JSON.parse(await readFile(new URL('snapshot.json',dir),'utf8'));}catch{}
const prediction=previous?.hash===hash?previous.prediction:predict(data,50000,20261013);const snapshot={schemaVersion:1,data,prediction,hash};const text=JSON.stringify(snapshot);await writeFile(new URL('snapshot.tmp',dir),text);await rename(new URL('snapshot.tmp',dir),new URL('snapshot.json',dir));if(previous?.hash!==hash){await mkdir(new URL('history/',dir),{recursive:true});await writeFile(new URL(`history/${hash}.json`,dir),JSON.stringify({hash,season,round,prediction}));}await writeFile(new URL('status.json',dir),JSON.stringify({lastAttempt:fetchedAt,lastSuccess:fetchedAt,error:null}));log.log('Workers AI:',JSON.stringify(await syncWorkersAI(snapshot)));log.log(JSON.stringify({status:'updated',season,round,drivers:data.drivers.length,constructors:data.constructors.length,races:races.length,sprints:sprints.length,simulations:prediction.simulations,backtest:prediction.backtest}));}
await sync();
}else if(kind==='news'){
const root=new URL('data/live/',ROOT),file=new URL('news.json',root),draftFile=new URL('news-candidates.json',root);
const read=async(url,fallback)=>{try{return JSON.parse(await readFile(url,'utf8'));}catch{return fallback;}};
const atomic=async(url,x)=>{await writeFile(new URL(url.href+'.tmp'),JSON.stringify(x,null,2)+'\n');await rename(new URL(url.href+'.tmp'),url);};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#(?:x([\da-f]+)|(\d+));/gi,(_,hex,dec)=>String.fromCodePoint(parseInt(hex??dec,hex?16:10))).replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const get=async(url)=>{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('source_http_'+r.status);return r.text();};
await mkdir(root,{recursive:true});const saved=await read(file,{schemaVersion:1,articles:[]}),old=await read(draftFile,{candidates:[]});
try{
 const html=await get('https://www.formula1.com/en/latest');
 const paths=[...new Set([...html.matchAll(/href="(\/en\/latest\/article\/[^"<>]+)"/g)].map(m=>'https://www.formula1.com'+decode(m[1])))].filter(url=>!/(?:vote-for-|betting-|power-rankings-|winners-and-)/.test(url)).slice(0,30);
 if(!paths.length)throw Error('news_index_changed');
 const urls=[...new Set([...paths,...saved.articles.map(a=>a.source.url)])],candidates=new Map(old.candidates.map(c=>[c.source.url,c]));const failures=[];
 for(const url of urls){
  if(new URL(url).hostname!=='www.formula1.com'||!new URL(url).pathname.startsWith('/en/latest/article/'))continue;
  try{const body=await get(url),meta=k=>{const m=body.match(new RegExp('<meta[^>]+(?:property|name)="'+k+'"[^>]+content="([^"]+)"'));return m?decode(m[1]):null;};
   const source={url,title:meta('og:title'),description:meta('description'),publishedAt:body.match(/"datePublished":"([^"]+)"/)?.[1],imageUrl:meta('og:image')};
   if(!source.title||!source.description||!source.imageUrl||!source.publishedAt||!Number.isFinite(Date.parse(source.publishedAt))||Date.parse(source.publishedAt)>Date.now())throw Error('invalid_news_metadata');
   if(new URL(source.imageUrl).hostname!=='media.formula1.com')throw Error('unknown_image_host');
   const sourceHash=createHash('sha256').update(JSON.stringify(source)).digest('hex');candidates.set(url,{source,sourceHash,fetchedAt:new Date().toISOString()});
   const article=saved.articles.find(a=>a.source.url===url);if(article&&article.sourceHash!==sourceHash){article.source=source;article.sourceHash=sourceHash;}
  }catch(e){failures.push({url,reason:e.message});}
 }
 const checkedAt=new Date().toISOString();await atomic(draftFile,{checkedAt,candidates:[...candidates.values()],failures});await atomic(file,{...saved,checkedAt,status:failures.length?'error':'ready'});
 log.log(JSON.stringify({state:failures.length?'partial':'ready',candidates:candidates.size,articles:saved.articles.length,errors:failures.length,failures}));
}catch{await atomic(file,{...saved,status:'error',checkedAt:new Date().toISOString()});log.log(JSON.stringify({state:'source_unavailable',preserved:saved.articles.length}));}
}else if(kind==='upgrades'){
const root=ROOT,dir=new URL('data/live/',root);
const {data}=JSON.parse(await readFile(new URL('snapshot.json',dir),'utf8'));
const target=new URL('upgrades.json',dir);
let previous={schemaVersion:1,season:data.season,checkedAt:null,documents:[],entries:[],noUpdates:[],checks:[]};
try {previous=JSON.parse(await readFile(target,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(previous.season!==data.season)throw Error('Upgrade season mismatch');
async function request(url){const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r;}
const checks=[],documents=new Map(previous.documents.map(d=>[d.id,d]));
await mkdir(new URL('upgrade-sources/',dir),{recursive:true});
// Discover the actual event URLs from the official directory, not guessed PDF paths.
const indexUrl='https://www.fia.com/documents/formula-1';
let index='',indexError;
try{index=await(await request(indexUrl)).text();}catch(e){indexError=e.message;}
const options=[...index.matchAll(/<option value="([^"]*\/event\/[^\"]+)">([^<]+)<\/option>/g)];
const normalize=s=>s.toLowerCase().replace(/grand prix/g,'').replace(/[^a-z0-9]/g,'');
const now=new Date().toISOString();
for(const race of data.schedule){
 const check={round:race.round,raceName:race.raceName,checkedAt:now,status:'not-published'};
 try{
  if(indexError)throw Error(`FIA directory: ${indexError}`);
  const eventName=({'Bahrain Grand Prix in Malaysia':'Bahrain Grand Prix','Barcelona Grand Prix':'Barcelona-Catalunya Grand Prix'})[race.raceName]??race.raceName;
  const match=options.find(([, ,label])=>label===eventName)??(eventName==='Barcelona-Catalunya Grand Prix'?['','/documents/formula-1/event/Barcelona-Catalunya%20Grand%20Prix',eventName]:options.find(([, ,label])=>normalize(label)===normalize(eventName)));
  if(!match)throw Error('No matching event in FIA directory');
  const eventUrl=new URL(match[1],'https://www.fia.com').href;
  const html=await(await request(eventUrl)).text();
  if(!html.includes('document-row'))throw Error('Unrecognized FIA event page');
  const rows=[...html.matchAll(/<li class="document-row[^]*?<\/li>/g)].map(m=>m[0]);
  for(const row of rows){
   const href=row.match(/href="([^\"]+car_presentation_submissions[^\"]*\.pdf)"/i)?.[1];
   if(!href||!href.includes(String(data.season)))continue;
   const url=new URL(href,'https://www.fia.com').href;
   const response=await request(url),bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('Invalid PDF response');
   const hash=createHash('sha256').update(bytes).digest('hex');
   const id=`fia-${data.season}-r${race.round}-${createHash('sha256').update(url).digest('hex').slice(0,10)}`;
   const localPath=`data/live/upgrade-sources/${id}-${hash.slice(0,12)}.pdf`;
   await writeFile(new URL(localPath,root),bytes);
   const old=documents.get(id);
   documents.set(id,{...old,id,round:race.round,raceName:race.raceName,url,indexUrl:eventUrl,publishedLabel:row.match(/date-display-single">([^<]+)/)?.[1]??'',fetchedAt:now,hash,localPath});
   check.status='available';
  }
 }catch(e){check.status='error';check.error=e.message;}
 checks.push(check);log.log(`R${race.round} ${race.raceName}: ${check.status}${check.error?' — '+check.error:''}`);
}
const snapshot={...previous,checkedAt:now,documents:[...documents.values()].sort((a,b)=>Number(a.round)-Number(b.round)),checks};
await writeFile(new URL('upgrades.json.tmp',dir),JSON.stringify(snapshot,null,2)+'\n');
await rename(new URL('upgrades.json.tmp',dir),target);
log.log(JSON.stringify({documents:snapshot.documents.length,entries:snapshot.entries.length,errors:checks.filter(c=>c.status==='error').length}));

}else throw Error('unknown_collector');
 const result={...initial};
 for(const k of touched){
  if(k.startsWith('history/')){const item=JSON.parse(files.get(k));const h=(result['history.json']??[]).filter(x=>x.hash!==item.hash);result['history.json']=[item,...h].slice(0,10);}
  else result[k]=JSON.parse(files.get(k));
 }
 return result;
}
