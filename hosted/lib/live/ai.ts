import 'server-only';
import {reviewedCommentary,validateAnalysis} from './editorial-record.mjs';
const AI_MODEL='gpt-6-luna',LEGACY_AI_MODEL='@cf/qwen/qwen3-30b-a3b-fp8';
import {readFile} from '@/lib/storage';
import {createHash} from 'node:crypto';
import path from 'node:path';
import type {LiveSnapshot} from './types';
interface Bilingual {zh:string;en:string}
export interface AIAnalysis {key:string;snapshotHash:string;sourceId:string;model:string;author?:string;modelVersion?:string;simulations?:number;review?:{reviewer:string;reviewedAt:string;outputHash:string};generatedAt:string;output:{headline:Bilingual;observations:(Bilingual&{kind:'inference';sourceIds:string[]})[];limitations:Bilingual}}
export async function getAIAnalysis(snapshot:LiveSnapshot){
 const dir=path.join(process.cwd(),'data/live/ai');
 for(const model of ['codex-reviewed',AI_MODEL,LEGACY_AI_MODEL]){
  const key=createHash('sha256').update([snapshot.hash,snapshot.prediction.modelVersion,model,'race-explanation-v2'].join(':')).digest('hex');
  try{const analysis=JSON.parse(await readFile(path.join(dir,key+'.json'),'utf8')) as AIAnalysis;
   if(analysis.key!==key||analysis.model!==model||analysis.snapshotHash!==snapshot.hash||analysis.sourceId!==snapshot.data.sourceId)continue;
   if(!reviewedCommentary(analysis,snapshot))continue;validateAnalysis(analysis.output,snapshot.data.sourceId);
   return {state:'ready',analysis};
  }catch{}
 }
 let state='not_configured';try{state=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')).state;if(state==='ready')state='pending';}catch{}
 return {state,analysis:null};
}
