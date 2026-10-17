import 'server-only';
import {readFile} from '@/lib/storage';
import {createHash} from 'node:crypto';
import path from 'node:path';
import type {LiveSnapshot} from './types';
interface Bilingual {zh:string;en:string}
export interface AIAnalysis {key:string;snapshotHash:string;sourceId:string;model:string;generatedAt:string;output:{headline:Bilingual;observations:(Bilingual&{kind:'inference';sourceIds:string[]})[];limitations:Bilingual}}
export async function getAIAnalysis(snapshot:LiveSnapshot){const model='@cf/qwen/qwen3-30b-a3b-fp8';const key=createHash('sha256').update([snapshot.hash,snapshot.prediction.modelVersion,model,'race-explanation-v2'].join(':')).digest('hex');const dir=path.join(process.cwd(),'data/live/ai');try{const analysis=JSON.parse(await readFile(path.join(dir,key+'.json'),'utf8')) as AIAnalysis;if(analysis.snapshotHash!==snapshot.hash||analysis.sourceId!==snapshot.data.sourceId)throw Error('mismatch');return {state:'ready',analysis};}catch{let state='not_configured';try{state=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')).state;if(state==='ready')state='pending';}catch{}return {state,analysis:null};}}
