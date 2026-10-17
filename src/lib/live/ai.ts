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
 let state='not_configured';try{state=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')).state;if(state==='ready')state='pending';}catch{}
 return {state,analysis:null};
}
