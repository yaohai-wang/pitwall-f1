import {createHash} from 'node:crypto';
import type {UpgradeEntry} from './upgrade-types.ts';
import {AI_MODEL} from '../ai/config.mjs';
export const UPGRADE_AI_MODEL=AI_MODEL;
export const UPGRADE_PROMPT_VERSION='upgrade-effects-v1';
export const analysisFields=['summary','mechanism','effect','conditions','tradeoff','verification'] as const;
type Bilingual={zh:string;en:string};
export type UpgradeAnalysisOutput=Record<typeof analysisFields[number],Bilingual>&{entryId:string;sourceIds:string[];kind:'inference'};
export interface UpgradeAnalysisRecord {key:string;entryId:string;sourceHash:string;model:string;promptVersion:string;generatedAt:string;output:UpgradeAnalysisOutput;draftOutput?:UpgradeAnalysisOutput;review?:{reviewer:string;reviewedAt:string;outputHash:string;note:string}}
export interface UpgradeAnalysisCache {records:Record<string,UpgradeAnalysisRecord>;state:string}
export function upgradeAnalysisKey(entry:UpgradeEntry,model:string=UPGRADE_AI_MODEL){return createHash('sha256').update(JSON.stringify({model,prompt:UPGRADE_PROMPT_VERSION,id:entry.id,documentId:entry.documentId,sourceHash:entry.sourceHash,teamId:entry.teamId,round:entry.round,part:entry.part,location:entry.location,page:entry.page,title:entry.title,changes:entry.changes,purpose:entry.purpose})).digest('hex');}
export function validateUpgradeAnalysis(value:unknown,entry:UpgradeEntry):UpgradeAnalysisOutput{
 if(!value||typeof value!=='object')throw Error('invalid_model_output');
 const v=value as UpgradeAnalysisOutput;
 if(v.entryId!==entry.id||v.kind!=='inference'||!Array.isArray(v.sourceIds)||v.sourceIds.length!==1||v.sourceIds[0]!==entry.documentId)throw Error('invalid_model_evidence');
 const result={entryId:entry.id,sourceIds:[entry.documentId],kind:'inference'} as UpgradeAnalysisOutput;
 for(const field of analysisFields){const item=v[field];for(const lang of ['zh','en'] as const){const s=item?.[lang];if(typeof s!=='string'||!s.trim()||s.length>(lang==='zh'?240:600)||/[0-9%<>]|https?:|一定会|必然|保证提升|guaranteed improvement/i.test(s))throw Error('invalid_model_output');}result[field]={zh:item.zh.trim(),en:item.en.trim()};}
 if(!/可能|或许|有望|未必|不确定/.test(result.effect.zh)||! /\b(may|might|could|uncertain)\b/i.test(result.effect.en))throw Error('unqualified_prediction');
 return result;
}

export function analysisOutputHash(output:UpgradeAnalysisOutput){return createHash('sha256').update(JSON.stringify(output)).digest('hex');}
export function isReviewedAnalysis(record:UpgradeAnalysisRecord){return !!record.review?.reviewer&&Number.isFinite(Date.parse(record.review.reviewedAt))&&record.review.outputHash===analysisOutputHash(record.output);}
