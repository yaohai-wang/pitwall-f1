// Local data-only migration. Never imports an AI generator or writes its budget.
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {predict,SIMULATIONS,MODEL_VERSION} from '../src/lib/live/model.ts';
const file=new URL('../data/live/snapshot.json',import.meta.url),dir=new URL('../data/live/history/',import.meta.url);
const previous=JSON.parse(await readFile(file,'utf8')),data=structuredClone(previous.data);
const map=new Map();let offset=0,total=Infinity;
while(offset<total){const url=`https://api.jolpi.ca/ergast/f1/${data.season}/qualifying/?limit=100&offset=${offset}`;
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error(`Qualifying source HTTP ${response.status}`);
 const body=(await response.json()).MRData;if(body?.series!=='f1'||body.RaceTable?.season!==String(data.season)||!Number.isInteger(Number(body.total)))throw Error('Invalid qualifying source');
 total=Number(body.total);if(total>10000)throw Error('Unexpected pagination');let size=0;
 for(const race of body.RaceTable.Races){size+=race.QualifyingResults.length;if(Number(race.round)>data.round)continue;const existing=map.get(race.round);if(existing)existing.QualifyingResults.push(...race.QualifyingResults);else map.set(race.round,race);}
 if(!size&&offset<total)throw Error('Incomplete qualifying pages');offset+=size;
}
data.qualifying=[...map.values()].sort((a,b)=>Number(a.round)-Number(b.round));
const missing=[];
for(const race of data.races){const rows=map.get(race.round)?.QualifyingResults??[];if(new Set(rows.map(r=>r.Driver.driverId)).size!==rows.length||rows.some(r=>!/^\d+$/.test(r.position)||Number(r.position)<1))throw Error(`Invalid qualifying round ${race.round}`);const absent=race.Results.filter(r=>!rows.some(x=>x.Driver.driverId===r.Driver.driverId)).map(r=>r.Driver.driverId);if(absent.length)missing.push({round:race.round,driverIds:absent});}
data.qualifyingGaps=missing;
const source=`https://api.jolpi.ca/ergast/f1/${data.season}/qualifying/`;if(!data.sourceUrls.includes(source))data.sourceUrls.push(source);
// Preserve the original race data cutoff, fetch time and all official scoring fields.
data.qualifyingFetchedAt=new Date().toISOString();
const prediction=predict(data,SIMULATIONS,20261013);const hash=createHash('sha256').update(JSON.stringify({...data,fetchedAt:null})).digest('hex');
await mkdir(dir,{recursive:true});await writeFile(new URL(`${previous.hash}.json`,dir),JSON.stringify({hash:previous.hash,season:data.season,round:data.round,prediction:previous.prediction}));
await writeFile(new URL('snapshot.tmp',file),JSON.stringify({...previous,data,prediction,hash,historicalForecast:previous.historicalForecast??{hash:previous.hash,modelVersion:previous.prediction.modelVersion,sourceId:previous.data.sourceId,asOf:previous.data.asOf}}));await rename(new URL('snapshot.tmp',file),file);
await writeFile(new URL(`${hash}.json`,dir),JSON.stringify({hash,season:data.season,round:data.round,prediction}));
console.log(JSON.stringify({rounds:data.qualifying.length,missing,ruleVersion:prediction.ruleVersion,unresolvedDrivers:prediction.unresolvedDrivers,unresolvedConstructors:prediction.unresolvedConstructors,aiCalls:0}));
