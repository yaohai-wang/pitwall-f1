import 'server-only';
import {readFile} from '@/lib/storage';
import path from 'node:path';
import type {UpgradeSnapshot} from './upgrade-types';
import {upgradeAnalysisKey,isReviewedAnalysis,validateUpgradeAnalysis,UPGRADE_AI_MODEL,UPGRADE_PROMPT_VERSION,type UpgradeAnalysisCache,type UpgradeAnalysisRecord} from './upgrade-analysis';
export async function getUpgradeAnalysis(data:UpgradeSnapshot):Promise<UpgradeAnalysisCache>{
 const dir=path.join(process.cwd(),'data/live/ai/upgrades');
 const records:UpgradeAnalysisCache['records']={};
 for(const entry of data.entries){
  if(!data.documents.some(d=>d.id===entry.documentId&&d.hash===entry.sourceHash))continue;
  const key=upgradeAnalysisKey(entry);
  try{const record=JSON.parse(await readFile(path.join(dir,key+'.json'),'utf8')) as UpgradeAnalysisRecord;
   if(!isReviewedAnalysis(record)||record.key!==key||record.entryId!==entry.id||record.sourceHash!==entry.sourceHash||record.model!==UPGRADE_AI_MODEL||record.promptVersion!==UPGRADE_PROMPT_VERSION||!Number.isFinite(Date.parse(record.generatedAt)))continue;
   records[entry.id]={key:record.key,entryId:record.entryId,sourceHash:record.sourceHash,model:record.model,promptVersion:record.promptVersion,generatedAt:record.generatedAt,review:record.review,output:validateUpgradeAnalysis(record.output,entry)};
  }catch{}
 }
 let state='pending';try{state=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8')).state;}catch{}
 return {records,state};
}
