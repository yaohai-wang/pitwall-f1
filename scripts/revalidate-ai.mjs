// Revalidate a previously rejected provider response after a validator-only repair.
// Does not call any API or alter the request budget.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {analysisKey,validateAnalysis,AI_MODEL,PROMPT_VERSION} from './workers-ai.mjs';
const root=new URL('../data/live/',import.meta.url),ai=new URL('ai/',root);
const snapshot=JSON.parse(await readFile(new URL('snapshot.json',root),'utf8'));
const rejected=JSON.parse(await readFile(new URL('rejected.json',ai),'utf8'));
if(rejected.key!==analysisKey(snapshot)||rejected.snapshotHash!==snapshot.hash||rejected.model!==AI_MODEL||rejected.promptVersion!==PROMPT_VERSION)throw Error('Rejected response provenance mismatch; do not reattribute an older response.');
const output=validateAnalysis(typeof rejected.raw==='string'?JSON.parse(rejected.raw):rejected.raw,snapshot.data.sourceId);
const key=analysisKey(snapshot),generatedAt=rejected.generatedAt;
const record={key,snapshotHash:snapshot.hash,model:AI_MODEL,promptVersion:PROMPT_VERSION,generatedAt,sourceId:snapshot.data.sourceId,output,validationNote:'F1 is a sport name, not a numerical claim. Removed universal simulation claim. Limitations are rendered from program-owned model assumptions.'};
await writeFile(new URL(key+'.tmp',ai),JSON.stringify(record));await rename(new URL(key+'.tmp',ai),new URL(key+'.json',ai));await writeFile(new URL('status.json',ai),JSON.stringify({state:'ready',key,updatedAt:new Date().toISOString()}));console.log(JSON.stringify({state:'ready',model:AI_MODEL,observations:output.observations.length,networkCalls:0}));
