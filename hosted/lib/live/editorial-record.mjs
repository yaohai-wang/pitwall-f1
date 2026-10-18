import {createHash} from 'node:crypto';
export const CODEX_EDITOR='codex-reviewed';
export const outputHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const commentaryKey=(snapshot,model=CODEX_EDITOR)=>outputHashText([snapshot.hash,snapshot.prediction.modelVersion,model,'race-explanation-v2'].join(':'));
const outputHashText=value=>createHash('sha256').update(value).digest('hex');
export function reviewedCommentary(record,snapshot){
 if(record?.model!==CODEX_EDITOR)return true; // historical provider records retain their original format
 return record.key===commentaryKey(snapshot)&&record.snapshotHash===snapshot.hash&&record.modelVersion===snapshot.prediction.modelVersion&&record.simulations===snapshot.prediction.simulations&&record.sourceId===snapshot.data.sourceId&&record.author==='Codex'&&record.review?.reviewer&&Number.isFinite(Date.parse(record.review.reviewedAt))&&record.review.outputHash===outputHash(record.output);
}

export function validateAnalysis(value,sourceId){const text=(s)=>typeof s==='string'&&s.length>0&&s.length<=1200&&!/[0-9%<>]/.test(s.replace(/\bF1\b/g,'Formula One').replace(/F1(?=[\u4e00-\u9fff])/g,'一级方程式'));const bilingual=v=>v&&text(v.zh)&&text(v.en);if(!value||!bilingual(value.headline)||!bilingual(value.limitations)||!Array.isArray(value.observations)||value.observations.length<1||value.observations.length>3)throw Error('invalid_model_output');for(const item of value.observations){if(item.kind!=='inference'||!bilingual(item)||!Array.isArray(item.sourceIds)||item.sourceIds.length!==1||item.sourceIds[0]!==sourceId)throw Error('invalid_model_evidence');}const observations=value.observations.filter(item=>!/(all simulations|every simulation|所有模拟中都)/i.test(item.en+' '+item.zh));if(!observations.length)throw Error('invalid_model_evidence');return {...value,observations};}
