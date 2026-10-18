import {prepareModel,type PreparedModel} from './live/model';
import type {LiveData,Race} from './live/types';
export interface PrepareState {model:PreparedModel;count:number;score:number[];weight:number[];fail:number[];starts:number[]}
export function startPreparation(data:LiveData,rounds:string[],stride:number):PrepareState{
 const model=prepareModel(data),done=new Set(rounds),sprints=new Set(data.sprints.map(r=>r.round));
 model.stride=stride;model.dc=Array(model.drivers.length*stride).fill(0);model.tc=Array(model.teams.length*stride).fill(0);model.dq=Array(model.dc.length).fill(0);model.tq=Array(model.tc.length).fill(0);model.qualifying=true;
 model.events=[...data.schedule].sort((a,b)=>Number(a.round)-Number(b.round)).flatMap(r=>[...(r.Sprint&&!sprints.has(r.round)?[true]:[]),...(!done.has(r.round)?[false]:[])]);model.remainingSprints=model.events.filter(Boolean).length;
 const n=model.activeDrivers.length;return {model,count:rounds.length,score:Array(n).fill(0),weight:Array(n).fill(0),fail:Array(n).fill(1),starts:Array(n).fill(12)};
}
export function prepareRace(state:PrepareState,race:Race,qualifying:Race|null,index:number){
 const {model:m}=state,w=Math.pow(.86,state.count-1-index),results=race.Results??[],qr=qualifying?.QualifyingResults??[];
 for(let a=0;a<m.activeDrivers.length;a++){const r=results.find(r=>r.Driver.driverId===m.drivers[m.activeDrivers[a]].id);if(!r)continue;state.score[a]+=w*(1-(Number(r.position)-1)/Math.max(1,results.length-1));state.weight[a]+=w;state.starts[a]++;if(!(r.status==='Finished'||/^\+\d+ Laps?$/.test(r.status)))state.fail[a]++;}
 const count=(r:{position:string;Driver:{driverId:string};Constructor:{constructorId:string}},d:number[],t:number[])=>{const di=m.drivers.findIndex(x=>x.id===r.Driver.driverId),ti=m.teams.findIndex(x=>x.id===r.Constructor.constructorId),p=Number(r.position)-1;if(di>=0)d[di*m.stride+p]++;if(ti>=0)t[ti*m.stride+p]++;};
 for(const r of results)if(/^\d+$/.test(r.positionText))count(r,m.dc,m.tc);
 m.qualifying=m.qualifying&&!!qr.length&&results.every(r=>qr.some(x=>x.Driver.driverId===r.Driver.driverId))&&qr.every(x=>/^\d+$/.test(x.position)&&Number(x.position)>0&&Number(x.position)<=m.stride);
 for(const r of qr){const p=Number(r.position)-1;if(Number.isInteger(p)&&p>=0&&p<m.stride)count(r,m.dq,m.tq);}
 return state;
}
export function finishPreparation(s:PrepareState){s.model.strength=s.score.map((v,i)=>Math.exp(5*(s.weight[i]?v/s.weight[i]:.25)));s.model.dnf=s.fail.map((v,i)=>v/s.starts[i]);return s.model;}
