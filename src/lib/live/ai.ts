import 'server-only';
import {AI_MODEL,LEGACY_AI_MODEL} from '../ai/config.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import type {LiveSnapshot} from './types';
interface Bilingual {zh:string;en:string}
export interface AIAnalysis {key:string;snapshotHash:string;sourceId:string;model:string;generatedAt:string;output:{headline:Bilingual;observations:(Bilingual&{kind:'inference';sourceIds:string[]})[];limitations:Bilingual}}
export async function getAIAnalysis(snapshot:LiveSnapshot){
 const dir=path.join(process.cwd(),'data/live/ai');
 for(const model of [AI_MODEL,LEGACY_AI_MODEL]){
  const key=createHash('sha256').update([snapshot.hash,snapshot.prediction.modelVersion,model,'race-explanation-v2'].join(':')).digest('hex');
  try{const analysis=JSON.parse(await readFile(path.join(dir,key+'.json'),'utf8')) as AIAnalysis;
   if(analysis.key!==key||analysis.model!==model||analysis.snapshotHash!==snapshot.hash||analysis.sourceId!==snapshot.data.sourceId)continue;
   return {state:'ready',analysis};
  }catch{}
 }
 // A rule-only migration can retain the last verified interpretation, explicitly historical.
 const prior=snapshot.historicalForecast;
 if(prior&&prior.sourceId===snapshot.data.sourceId&&prior.asOf===snapshot.data.asOf&&/^[a-f0-9]{64}$/.test(prior.hash)){
  try{
   const record=JSON.parse(await readFile(path.join(process.cwd(),'data/live/history',prior.hash+'.json'),'utf8'));
   if(record.hash===prior.hash&&record.prediction.modelVersion===prior.modelVersion&&record.prediction.sourceId===prior.sourceId&&record.prediction.asOf===prior.asOf){
    for(const model of [AI_MODEL,LEGACY_AI_MODEL]){
     const key=createHash('sha256').update([prior.hash,prior.modelVersion,model,'race-explanation-v2'].join(':')).digest('hex');
     try{const analysis=JSON.parse(await readFile(path.join(dir,key+'.json'),'utf8')) as AIAnalysis;
      if(analysis.key===key&&analysis.model===model&&analysis.snapshotHash===prior.hash&&analysis.sourceId===prior.sourceId)return {state:'historical',analysis};
     }catch{}
    }
   }
  }catch{}
 }
 let state='not_configured';try{state=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')).state;if(state==='ready')state='pending';}catch{}
 return {state,analysis:null};
}
