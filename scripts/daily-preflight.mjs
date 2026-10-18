import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readMaintenance} from './maintenance-client.mjs';
export const dailyFingerprint=summary=>createHash('sha256').update(JSON.stringify(['snapshot.json','news-candidates.json','fia-candidates.json'].map(k=>[k,summary.manifest[k]??null]))).digest('hex');
export async function checkDaily({origin,token,previous=null,fetchImpl=fetch,publishEnabled=false}){
 if(process.env.PAID_AI_DISABLED!=='1')throw Error('Daily commands require PAID_AI_DISABLED=1');
 if(origin!=='https://f1.youkai-ou.com'||!token||token.length<32)throw Error('Daily publication is not configured');
 const headers={Authorization:'Bearer '+token};
 const read=async path=>{const r=await fetchImpl(origin+path,{headers,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('maintenance_read_'+r.status);return r.json();};
 const summary=await read('/api/maintenance?summary=1'),fingerprint=dailyFingerprint(summary);
 if(summary.failure&&summary.failure.run_id!==previous?.reportedFailure) return {state:'source_failure',summary,fingerprint};
 if(previous?.fingerprint===fingerprint&&!(publishEnabled&&previous.publicationPending))return {state:'unchanged',fingerprint,version:summary.version};
 const source=await readMaintenance(origin,headers,fetchImpl);
 if(source.version!==summary.version)throw Error('source_revision_conflict');
 if(!source.data?.['snapshot.json']?.hash)throw Error('missing_online_snapshot');
 return {state:'review_required',fingerprint,version:source.version,summary,source};
}
const load=async p=>{try{return JSON.parse(await readFile(p,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const previous=await load('data/live/maintenance-state.json');
 const result=await checkDaily({origin:process.env.F1_PUBLIC_ORIGIN??'https://f1.youkai-ou.com',token:process.env.F1_UPDATE_TOKEN,publishEnabled:process.env.F1_DAILY_PUBLISH_ENABLED==='1',previous});
 if(result.state==='source_failure')await writeFile('data/live/maintenance-state.json',JSON.stringify({...previous,reportedFailure:result.summary.failure.run_id}));
 if(result.state==='review_required'){
  await writeFile('data/live/daily-source.json',JSON.stringify(result));
  if(result.source.data['fia-candidates.json'])await writeFile('data/live/fia-candidates.json',JSON.stringify(result.source.data['fia-candidates.json']));
  // The written forecast must be based on exactly the online snapshot, not a local recomputation.
  await writeFile('data/live/snapshot.json.tmp',JSON.stringify(result.source.data['snapshot.json']));
  await rename('data/live/snapshot.json.tmp','data/live/snapshot.json');
 }
 console.log(JSON.stringify({state:result.state,version:result.version,fingerprint:result.fingerprint,...(result.state==='source_failure'?{failure:result.summary.failure}:{})}));
}
