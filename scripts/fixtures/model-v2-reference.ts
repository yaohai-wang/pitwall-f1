import type {LiveData,Prediction,PredictionRow,Race,Result} from '../../src/lib/live/types';
import rules from '../../data/rules/2026.json' with {type:'json'};
const VERSION='recency-rank-monte-carlo-v2';
const GP=rules.grandPrix;
const SPRINT=rules.sprint;
const isFinish=(r:Result)=>r.status==='Finished'||/^\+\d+ Laps?$/.test(r.status);
function random(seed:number){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function strengths(races:Race[],ids:string[]){return ids.map(id=>{let score=0,weight=0,fail=1,starts=12;for(const [i,race] of races.entries()){const r=race.Results?.find(r=>r.Driver.driverId===id);if(!r)continue;const w=Math.pow(.86,races.length-1-i);score+=w*(1-(Number(r.position)-1)/Math.max(1,race.Results!.length-1));weight+=w;starts++;if(!isFinish(r))fail++;}return {strength:Math.exp(5*(weight?score/weight:.25)),dnf:fail/starts};});}
function order(ids:string[],s:ReturnType<typeof strengths>,rng:()=>number){return ids.map((id,i)=>({id,failed:rng()<s[i].dnf,key:-Math.log(Math.max(rng(),1e-12))/s[i].strength})).sort((a,b)=>Number(a.failed)-Number(b.failed)||a.key-b.key);}
// A2.1.4(c): race countback, then qualifying countback; incomplete evidence stays unresolved.
export function titleWinner(points:number[],counts:number[][],qualifying?:number[][]|null):number|null {
 if(!points.length)return null;
 let candidates=points.map((_,i)=>i).filter(i=>points[i]===Math.max(...points));
 for(const table of [counts,qualifying]){
  if(candidates.length===1)return candidates[0];
  if(!table||candidates.some(i=>!table[i]))return null;
  candidates.sort((a,b)=>compareCounts(table[b],table[a]));
  const best=candidates[0];candidates=candidates.filter(i=>compareCounts(table[i],table[best])===0);
 }
 return candidates.length===1?candidates[0]:null;
}
function compareCounts(a:number[],b:number[]){for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]??0)!==(b[i]??0))return(a[i]??0)-(b[i]??0);}return 0;}
export function backtest(races:Race[],seed:number){let brier=0,logLoss=0,uniformBrier=0,uniformLogLoss=0,n=0;for(let cut=5;cut<races.length;cut++){const train=races.slice(0,cut),ids=train.at(-1)!.Results!.map(r=>r.Driver.driverId),s=strengths(train,ids),rng=random(seed+cut),wins=ids.map(()=>0);const actual=races[cut].Results?.find(r=>r.position==='1')?.Driver.driverId;if(!actual||!ids.includes(actual))continue;for(let k=0;k<2000;k++){const result=order(ids,s,rng).find(r=>!r.failed);if(result)wins[ids.indexOf(result.id)]++;}const total=wins.reduce((a,b)=>a+b,0);const p=wins.map(v=>(v+1)/(total+ids.length));brier+=p.reduce((sum,v,i)=>sum+(v-(ids[i]===actual?1:0))**2,0);logLoss-=Math.log(p[ids.indexOf(actual)]);uniformBrier+=1-1/ids.length;uniformLogLoss+=Math.log(ids.length);n++;}return {races:n,brier:n?brier/n:0,logLoss:n?logLoss/n:0,uniformBrier:n?uniformBrier/n:0,uniformLogLoss:n?uniformLogLoss/n:0};}
export function predict(data:LiveData,simulations=50000,seed=20261013):Prediction {
 if(!Number.isInteger(simulations)||simulations<1)throw Error('Invalid simulation count');
 const races=data.races.filter(r=>Number(r.round)<=data.round),latest=races.at(-1);if(!latest?.Results?.length)throw Error('No completed race');
 const ids=data.drivers.map(d=>d.Driver.driverId),teams=data.constructors.map(c=>c.Constructor.constructorId),active=latest.Results.map(r=>r.Driver.driverId),membership=new Map(latest.Results.map(r=>[r.Driver.driverId,r.Constructor.constructorId]));
 if(active.some(id=>!ids.includes(id))||[...membership.values()].some(id=>!teams.includes(id)))throw Error('Unresolved current entry');
 const s=strengths(races,active),rng=random(seed),future=data.schedule.filter(r=>Number(r.round)>data.round),gpDone=new Set(races.map(r=>r.round)),spDone=new Set(data.sprints.map(r=>r.round));
 const events=data.schedule.flatMap(r=>[...(!gpDone.has(r.round)?[{race:r,sprint:false}]:[]),...(r.Sprint&&!spDone.has(r.round)?[{race:r,sprint:true}]:[])]).sort((a,b)=>Number(a.race.round)-Number(b.race.round)||Number(b.sprint)-Number(a.sprint));
 const baseCounts=ids.map(()=>Array(active.length).fill(0)),baseTeamCounts=teams.map(()=>Array(active.length).fill(0));
 for(const race of races)for(const r of race.Results??[]){if(!/^\d+$/.test(r.positionText))continue;const d=ids.indexOf(r.Driver.driverId),t=teams.indexOf(r.Constructor.constructorId),p=Number(r.position)-1;if(d>=0)baseCounts[d][p]=(baseCounts[d][p]??0)+1;if(t>=0)baseTeamCounts[t][p]=(baseTeamCounts[t][p]??0)+1;}
 const qualifying=(data.qualifying??[]).filter(q=>races.some(r=>r.round===q.round));
 const completeQualifying=races.every(r=>{const q=qualifying.find(q=>q.round===r.round);return q?.QualifyingResults?.length&&r.Results!.every(result=>q.QualifyingResults!.some(x=>x.Driver.driverId===result.Driver.driverId))&&q.QualifyingResults.every(x=>/^\d+$/.test(x.position)&&Number(x.position)>0);});
 const baseDQ=ids.map(()=>Array(active.length).fill(0)),baseTQ=teams.map(()=>Array(active.length).fill(0));
 for(const q of qualifying)for(const r of q.QualifyingResults??[]){const d=ids.indexOf(r.Driver.driverId),t=teams.indexOf(r.Constructor.constructorId),p=Number(r.position)-1;if(!Number.isInteger(p)||p<0)continue;if(d>=0)baseDQ[d][p]=(baseDQ[d][p]??0)+1;if(t>=0)baseTQ[t][p]=(baseTQ[t][p]??0)+1;}
 const dw=ids.map(()=>0),tw=teams.map(()=>0),dp=ids.map(()=>[] as number[]),tp=teams.map(()=>[] as number[]);let ud=0,ut=0;
 for(let iteration=0;iteration<simulations;iteration++){
  const points=data.drivers.map(d=>Number(d.points)),teamPoints=data.constructors.map(t=>Number(t.points)),dc=baseCounts.map(c=>[...c]),tc=baseTeamCounts.map(c=>[...c]),dq=baseDQ.map(c=>[...c]),tq=baseTQ.map(c=>[...c]);
  for(const event of events){if(!event.sprint&&completeQualifying){const q=order(active,s,rng);q.forEach((entry,pos)=>{const di=ids.indexOf(entry.id),ti=teams.indexOf(membership.get(entry.id)!);dq[di][pos]=(dq[di][pos]??0)+1;tq[ti][pos]=(tq[ti][pos]??0)+1;});}const result=order(active,s,rng);for(let pos=0;pos<result.length;pos++){const entry=result[pos],di=ids.indexOf(entry.id),ti=teams.indexOf(membership.get(entry.id)!);const gain=entry.failed?0:(event.sprint?SPRINT:GP)[pos]??0;points[di]+=gain;teamPoints[ti]+=gain;if(!event.sprint&&!entry.failed){dc[di][pos]++;tc[ti][pos]++;}}}
  const d=titleWinner(points,dc,completeQualifying?dq:null),t=titleWinner(teamPoints,tc,completeQualifying?tq:null);if(d===null)ud++;else dw[d]++;if(t===null)ut++;else tw[t]++;
  points.forEach((p,i)=>dp[i].push(p));teamPoints.forEach((p,i)=>tp[i].push(p));
 }
 const row=(id:string,name:string,teamId:string,points:number,w:number,samples:number[],isActive:boolean):PredictionRow=>{samples.sort((a,b)=>a-b);const p=w/simulations;return{id,name,teamId,points,probability:p*100,samplingError:Math.sqrt(p*(1-p)/simulations)*100,interval:[samples[Math.floor(simulations*.05)],samples[Math.min(simulations-1,Math.floor(simulations*.95))]],mean:samples.reduce((a,b)=>a+b,0)/simulations,active:isActive};};
 return {modelVersion:VERSION,ruleVersion:rules.ruleVersion,seed,simulations,asOf:data.asOf,generatedAt:new Date().toISOString(),sourceId:data.sourceId,remainingRaces:future.length,remainingSprints:events.filter(e=>e.sprint).length,drivers:data.drivers.map((d,i)=>row(ids[i],`${d.Driver.givenName} ${d.Driver.familyName}`,membership.get(ids[i])??d.Constructors.at(-1)!.constructorId,Number(d.points),dw[i],dp[i],active.includes(ids[i]))),constructors:data.constructors.map((t,i)=>row(teams[i],t.Constructor.name,teams[i],Number(t.points),tw[i],tp[i],true)),unresolvedDrivers:ud/simulations*100,unresolvedConstructors:ut/simulations*100,backtest:backtest(races,seed),status:events.length?'experimental':'complete'};
}
