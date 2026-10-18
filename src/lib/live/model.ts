import type {LiveData,Prediction,PredictionRow,Race,Result} from './types';
import rules from '../../../data/rules/2026.json' with {type:'json'};
export const MODEL_VERSION='recency-rank-monte-carlo-v3-typed';
export const SIMULATIONS=1024;
export const BATCH_SIZE=32;
const INCREMENT=0x6D2B79F5;
const isFinish=(r:Result)=>r.status==='Finished'||/^\+\d+ Laps?$/.test(r.status);
function random(seed:number){let state=seed>>>0;return()=>{state=(state+INCREMENT)>>>0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function strengths(races:Race[],ids:string[]){return ids.map(id=>{let score=0,weight=0,fail=1,starts=12;for(let i=0;i<races.length;i++){const race=races[i],r=race.Results?.find(r=>r.Driver.driverId===id);if(!r)continue;const w=Math.pow(.86,races.length-1-i);score+=w*(1-(Number(r.position)-1)/Math.max(1,race.Results!.length-1));weight+=w;starts++;if(!isFinish(r))fail++;}return {strength:Math.exp(5*(weight?score/weight:.25)),dnf:fail/starts};});}
function compareCounts(a:ArrayLike<number>,b:ArrayLike<number>){for(let i=0;i<Math.max(a.length,b.length);i++){const delta=(a[i]??0)-(b[i]??0);if(delta)return delta;}return 0;}
export function titleWinner(points:number[],counts:number[][],qualifying?:number[][]|null):number|null{
 if(!points.length)return null;const max=Math.max(...points);let candidates=points.map((_,i)=>i).filter(i=>points[i]===max);
 for(const table of [counts,qualifying]){if(candidates.length===1)return candidates[0];if(!table||candidates.some(i=>!table[i]))return null;candidates.sort((a,b)=>compareCounts(table[b],table[a]));const best=candidates[0];candidates=candidates.filter(i=>compareCounts(table[i],table[best])===0);}return candidates.length===1?candidates[0]:null;
}
export interface PreparedModel {
 drivers:{id:string;name:string;teamId:string;points:number;active:boolean}[];
 teams:{id:string;name:string;teamId:string;points:number;active:boolean}[];
 activeDrivers:number[];activeTeams:number[];strength:number[];dnf:number[];
 dc:number[];tc:number[];dq:number[];tq:number[];stride:number;qualifying:boolean;events:boolean[];
 season:number;round:number;asOf:string;sourceId:string;remainingRaces:number;remainingSprints:number;
}
export interface SimulationBatch {offset:number;count:number;seed:number;drivers:number[][];teams:number[][];driverWins:number[];teamWins:number[];unresolvedDrivers:number;unresolvedTeams:number}
export function prepareModel(data:LiveData):PreparedModel{
 const races=data.races.filter(r=>Number(r.round)<=data.round),latest=races.at(-1);if(!latest?.Results?.length)throw Error('No completed race');
 const ids=data.drivers.map(d=>d.Driver.driverId),teams=data.constructors.map(c=>c.Constructor.constructorId),active=latest.Results.map(r=>r.Driver.driverId),membership=new Map(latest.Results.map(r=>[r.Driver.driverId,r.Constructor.constructorId]));
 const activeDrivers=active.map(id=>ids.indexOf(id)),activeTeams=active.map(id=>teams.indexOf(membership.get(id)!));if(activeDrivers.includes(-1)||activeTeams.includes(-1))throw Error('Unresolved current entry');
 const stride=Math.max(active.length,...races.flatMap(r=>(r.Results??[]).map(x=>Number(x.position))));
 const dc=new Float64Array(ids.length*stride),tc=new Float64Array(teams.length*stride),dq=new Float64Array(dc.length),tq=new Float64Array(tc.length);
 for(const race of races)for(const r of race.Results??[]){if(!/^\d+$/.test(r.positionText))continue;const d=ids.indexOf(r.Driver.driverId),t=teams.indexOf(r.Constructor.constructorId),p=Number(r.position)-1;if(d>=0)dc[d*stride+p]++;if(t>=0)tc[t*stride+p]++;}
 const qualifying=(data.qualifying??[]).filter(q=>races.some(r=>r.round===q.round));
 const complete=races.every(r=>{const q=qualifying.find(q=>q.round===r.round);return q?.QualifyingResults?.length&&r.Results!.every(result=>q.QualifyingResults!.some(x=>x.Driver.driverId===result.Driver.driverId))&&q.QualifyingResults.every(x=>/^\d+$/.test(x.position)&&Number(x.position)>0&&Number(x.position)<=stride);});
 for(const q of qualifying)for(const r of q.QualifyingResults??[]){const d=ids.indexOf(r.Driver.driverId),t=teams.indexOf(r.Constructor.constructorId),p=Number(r.position)-1;if(!Number.isInteger(p)||p<0||p>=stride)continue;if(d>=0)dq[d*stride+p]++;if(t>=0)tq[t*stride+p]++;}
 const s=strengths(races,active),gpDone=new Set(races.map(r=>r.round)),spDone=new Set(data.sprints.map(r=>r.round)),events=[...data.schedule].sort((a,b)=>Number(a.round)-Number(b.round)).flatMap(r=>[...(r.Sprint&&!spDone.has(r.round)?[true]:[]),...(!gpDone.has(r.round)?[false]:[])]);
 return {drivers:data.drivers.map(d=>({id:d.Driver.driverId,name:`${d.Driver.givenName} ${d.Driver.familyName}`,teamId:membership.get(d.Driver.driverId)??d.Constructors.at(-1)!.constructorId,points:Number(d.points),active:active.includes(d.Driver.driverId)})),teams:data.constructors.map(t=>({id:t.Constructor.constructorId,name:t.Constructor.name,teamId:t.Constructor.constructorId,points:Number(t.points),active:true})),activeDrivers,activeTeams,strength:s.map(x=>x.strength),dnf:s.map(x=>x.dnf),dc:Array.from(dc),tc:Array.from(tc),dq:Array.from(dq),tq:Array.from(tq),stride,qualifying:complete,events,season:data.season,round:data.round,asOf:data.asOf,sourceId:data.sourceId,remainingRaces:data.schedule.filter(r=>Number(r.round)>data.round).length,remainingSprints:events.filter(Boolean).length};
}
// Each batch is independently reproducible: jump directly to its PRNG position.
// Reused typed buffers avoid allocations inside the iteration/event loops.
export function simulateBatch(model:PreparedModel,count=BATCH_SIZE,seed=20261013,offset=0):SimulationBatch{
 if(!Number.isInteger(count)||count<1||!Number.isInteger(offset)||offset<0)throw Error('Invalid batch range');
 const n=model.activeDrivers.length,nd=model.drivers.length,nt=model.teams.length,stride=model.stride;
 const draws=model.events.reduce((sum,sprint)=>sum+(model.qualifying&&!sprint?2:1)*n*2,0),rng=random((seed+Math.imul(Math.imul(offset,draws),INCREMENT))>>>0);
 const di=Int16Array.from(model.activeDrivers),ti=Int16Array.from(model.activeTeams),strength=Float64Array.from(model.strength),dnf=Float64Array.from(model.dnf),indices=new Int16Array(n),keys=new Float64Array(n),failed=new Uint8Array(n);
 const bp=Float64Array.from(model.drivers.map(d=>d.points)),bt=Float64Array.from(model.teams.map(t=>t.points)),points=new Float64Array(nd),teamPoints=new Float64Array(nt),baseDC=Float64Array.from(model.dc),baseTC=Float64Array.from(model.tc),baseDQ=Float64Array.from(model.dq),baseTQ=Float64Array.from(model.tq),dc=new Float64Array(baseDC.length),tc=new Float64Array(baseTC.length),dq=new Float64Array(baseDQ.length),tq=new Float64Array(baseTQ.length);
 const driverSamples=new Float64Array(nd*count),teamSamples=new Float64Array(nt*count),dw=new Uint32Array(nd),tw=new Uint32Array(nt);let ud=0,ut=0;
 const order=()=>{for(let i=0;i<n;i++){failed[i]=rng()<dnf[i]?1:0;keys[i]=-Math.log(Math.max(rng(),1e-12))/strength[i];let j=i-1;while(j>=0&&(failed[indices[j]]>failed[i]||(failed[indices[j]]===failed[i]&&keys[indices[j]]>keys[i]))){indices[j+1]=indices[j];j--;}indices[j+1]=i;}};
 const winner=(p:Float64Array,c:Float64Array,q:Float64Array)=>{let best=0,tied=false;for(let i=1;i<p.length;i++){let difference=p[i]-p[best];if(difference===0){for(let pos=0;pos<stride&&!difference;pos++)difference=c[i*stride+pos]-c[best*stride+pos];if(!difference&&model.qualifying)for(let pos=0;pos<stride&&!difference;pos++)difference=q[i*stride+pos]-q[best*stride+pos];}if(difference>0){best=i;tied=false;}else if(!difference)tied=true;}return tied?-1:best;};
 for(let iteration=0;iteration<count;iteration++){
  points.set(bp);teamPoints.set(bt);dc.set(baseDC);tc.set(baseTC);dq.set(baseDQ);tq.set(baseTQ);
  for(const sprint of model.events){if(!sprint&&model.qualifying){order();for(let pos=0;pos<n;pos++){const index=indices[pos];dq[di[index]*stride+pos]++;tq[ti[index]*stride+pos]++;}}order();const scoring=sprint?rules.sprint:rules.grandPrix;for(let pos=0;pos<n;pos++){const index=indices[pos],d=di[index],t=ti[index],gain=failed[index]?0:(scoring[pos]??0);points[d]+=gain;teamPoints[t]+=gain;if(!sprint&&!failed[index]){dc[d*stride+pos]++;tc[t*stride+pos]++;}}}
  const d=winner(points,dc,dq),t=winner(teamPoints,tc,tq);if(d<0)ud++;else dw[d]++;if(t<0)ut++;else tw[t]++;
  for(let i=0;i<nd;i++)driverSamples[i*count+iteration]=points[i];for(let i=0;i<nt;i++)teamSamples[i*count+iteration]=teamPoints[i];
 }
 return {offset,count,seed,drivers:Array.from({length:nd},(_,i)=>Array.from(driverSamples.subarray(i*count,(i+1)*count))),teams:Array.from({length:nt},(_,i)=>Array.from(teamSamples.subarray(i*count,(i+1)*count))),driverWins:Array.from(dw),teamWins:Array.from(tw),unresolvedDrivers:ud,unresolvedTeams:ut};
}
export function finishPrediction(model:PreparedModel,batches:SimulationBatch[],backtest:Prediction['backtest'],generatedAt=new Date().toISOString()):Prediction{
 const ordered=[...batches].sort((a,b)=>a.offset-b.offset),seed=ordered[0]?.seed;let count=0;for(const batch of ordered){if(batch.offset!==count||batch.seed!==seed)throw Error('Incomplete or mixed simulation batches');count+=batch.count;}if(!count)throw Error('No simulations');
 const rows=(entries:PreparedModel['drivers'],kind:'drivers'|'teams'):PredictionRow[]=>entries.map((entry,i)=>{const samples=Float64Array.from(ordered.flatMap(b=>b[kind][i])).sort();let sum=0;for(const p of samples)sum+=p;const wins=ordered.reduce((n,b)=>n+(kind==='drivers'?b.driverWins[i]:b.teamWins[i]),0),probability=wins/count;return {...entry,probability:probability*100,samplingError:Math.sqrt(probability*(1-probability)/count)*100,interval:[samples[Math.floor(count*.05)],samples[Math.min(count-1,Math.floor(count*.95))]],mean:sum/count};});
 return {modelVersion:MODEL_VERSION,ruleVersion:rules.ruleVersion,seed,simulations:count,asOf:model.asOf,generatedAt,sourceId:model.sourceId,remainingRaces:model.remainingRaces,remainingSprints:model.remainingSprints,drivers:rows(model.drivers,'drivers'),constructors:rows(model.teams,'teams'),unresolvedDrivers:ordered.reduce((n,b)=>n+b.unresolvedDrivers,0)/count*100,unresolvedConstructors:ordered.reduce((n,b)=>n+b.unresolvedTeams,0)/count*100,backtest,status:model.events.length?'experimental':'complete'};
}
export interface BacktestModel {cut:number;ids:string[];strength:number[];dnf:number[];actual:number}
export interface BacktestBatch {offset:number;count:number;wins:number[]}
export function prepareBacktest(races:Race[],cut:number):BacktestModel|null {
 const train=races.slice(0,cut),ids=train.at(-1)?.Results?.map(r=>r.Driver.driverId)??[],actual=ids.indexOf(races[cut]?.Results?.find(r=>r.position==='1')?.Driver.driverId??'');
 if(actual<0)return null;const s=strengths(train,ids);return {cut,ids,strength:s.map(x=>x.strength),dnf:s.map(x=>x.dnf),actual};
}
// Independent ranges preserve the original 2,000-sample walk-forward check.
export function simulateBacktest(model:BacktestModel,count=64,seed=20261013,offset=0):BacktestBatch {
 const rng=random((seed+model.cut+Math.imul(Math.imul(offset,model.ids.length*2),INCREMENT))>>>0),wins=new Uint32Array(model.ids.length);
 for(let k=0;k<count;k++){let winner=-1,best=Infinity;for(let i=0;i<wins.length;i++){const failed=rng()<model.dnf[i],key=-Math.log(Math.max(rng(),1e-12))/model.strength[i];if(!failed&&key<best){best=key;winner=i;}}if(winner>=0)wins[winner]++;}
 return {offset,count,wins:Array.from(wins)};
}
export function finishBacktest(model:BacktestModel,batches:BacktestBatch[]){
 const wins=new Uint32Array(model.ids.length);let count=0;for(const b of [...batches].sort((a,b)=>a.offset-b.offset)){if(b.offset!==count)throw Error('Incomplete backtest');count+=b.count;for(let i=0;i<wins.length;i++)wins[i]+=b.wins[i];}
 if(count!==2000)throw Error('Backtest requires 2,000 samples');const total=wins.reduce((a,b)=>a+b,0),p=Array.from(wins,v=>(v+1)/(total+wins.length));return {races:1,brier:p.reduce((sum,v,i)=>sum+(v-(i===model.actual?1:0))**2,0),logLoss:-Math.log(p[model.actual]),uniformBrier:1-1/wins.length,uniformLogLoss:Math.log(wins.length)};
}
export function combineBacktests(cuts:Prediction['backtest'][]):Prediction['backtest'] {const races=cuts.reduce((n,c)=>n+c.races,0);const average=(key:'brier'|'logLoss'|'uniformBrier'|'uniformLogLoss')=>races?cuts.reduce((n,c)=>n+c[key]*c.races,0)/races:0;return {races,brier:average('brier'),logLoss:average('logLoss'),uniformBrier:average('uniformBrier'),uniformLogLoss:average('uniformLogLoss')};}
export function backtest(races:Race[],seed:number){const cuts=[];for(let cut=5;cut<races.length;cut++){const model=prepareBacktest(races,cut);if(model)cuts.push(finishBacktest(model,[simulateBacktest(model,2000,seed)]));}return combineBacktests(cuts);}
export function predict(data:LiveData,simulations=SIMULATIONS,seed=20261013):Prediction {const model=prepareModel(data),batches:SimulationBatch[]=[];for(let offset=0;offset<simulations;offset+=BATCH_SIZE)batches.push(simulateBatch(model,Math.min(BATCH_SIZE,simulations-offset),seed,offset));return finishPrediction(model,batches,backtest(data.races.filter(r=>Number(r.round)<=data.round),seed));}
