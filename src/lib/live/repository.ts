import 'server-only';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {cache} from 'react';
import type {LiveSnapshot,Prediction} from './types';
export const isRealMode=()=>process.env.DATA_MODE!=='demo';
export const getLiveSnapshot=cache(async()=>{
 try {
  const snapshot=JSON.parse(await readFile(path.join(process.cwd(),'data/live/snapshot.json'),'utf8')) as LiveSnapshot;
  if(snapshot.schemaVersion!==1||snapshot.data.season!==2026||!snapshot.data.drivers.length||!snapshot.data.constructors.length||snapshot.prediction.sourceId!==snapshot.data.sourceId)throw Error('Invalid snapshot');
  let error:string|null=null;try{const status=JSON.parse(await readFile(path.join(process.cwd(),'data/live/status.json'),'utf8'));error=status.error;}catch{}
  const stale=Date.now()-Date.parse(snapshot.data.fetchedAt)>2*60*60*1000||!!error;
  return {snapshot,stale,error};
 }catch{return null;}
});
export const getForecastHistory=cache(async()=>{
 const {readdir}=await import('node:fs/promises');const dir=path.join(process.cwd(),'data/live/history');
 try{const files=(await readdir(dir)).filter(f=>f.endsWith('.json'));const list=await Promise.all(files.map(async f=>JSON.parse(await readFile(path.join(dir,f),'utf8')) as {hash:string;season:number;round:number;prediction:Prediction}));return list.sort((a,b)=>b.prediction.generatedAt.localeCompare(a.prediction.generatedAt)).slice(0,10);}catch{return [];}
});
