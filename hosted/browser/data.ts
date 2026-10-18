import {currentFiaEvidence} from '../lib/live/fia-review';
import type {FiaCandidates} from '../lib/live/fia-review';
import type {LivePageData} from '../components/live/LivePageData';
import type {LiveSnapshot} from '../lib/live/types';
import type {UpgradeAnalysisRecord} from '../lib/live/upgrade-analysis';
export interface PublicManifest {version:string;files:Record<string,{hash:string;url:string}>;assistantEnabled:boolean}
const promises=new Map<string,Promise<unknown>>();
async function hash(text:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function manifest():Promise<PublicManifest>{const r=await fetch('/api/public/manifest',{cache:'no-store'});if(!r.ok)throw Error('snapshot_unavailable');return r.json();}
export async function pageData(m:PublicManifest,path:string[]):Promise<LivePageData>{
 async function read<T>(key:string,fallback:T):Promise<T>{const f=m.files[key];if(!f)return fallback;let p=promises.get(f.hash);if(!p){p=fetch(f.url).then(async r=>{if(!r.ok)throw Error('snapshot_unavailable');const body=await r.text();if(await hash(body)!==f.hash)throw Error('snapshot_integrity');return JSON.parse(body);}).catch(e=>{promises.delete(f.hash);throw e;});promises.set(f.hash,p);}return p as Promise<T>;}
 const snapshot=await read<LiveSnapshot|null>('snapshot.json',null);if(!snapshot||snapshot.schemaVersion!==1||snapshot.data.season!==2026||snapshot.prediction.sourceId!==snapshot.data.sourceId)throw Error('snapshot_invalid');
 const status=await read<{error:string|null}>('status.json',{error:null}),team=path[0]==='teams'?path[1]:null,wantUpgrade=path[2]==='upgrades';
 const emptyUpgrades={schemaVersion:1 as const,season:2026,checkedAt:null,documents:[],entries:[],noUpdates:[],checks:[]};
 const [savedUpgrades,rawNews,rawPackages,history]=await Promise.all([read<LivePageData['upgrades']>('upgrades.json',emptyUpgrades),read<LivePageData['news']>('news.json',{checkedAt:null,status:'pending',articles:[]}),wantUpgrade?read<{packages:LivePageData['packages']}>('upgrade-packages.json',{packages:[]}):{packages:[]},path[0]==='championship'?read<LivePageData['history']>('history.json',[]):[]]);
 const upgrades=currentFiaEvidence(savedUpgrades,await read<FiaCandidates>('fia-candidates.json',{events:{}}));
 const news={...rawNews,articles:rawNews.articles.filter(a=>a.sourceHash===a.reviewedHash&&new URL(a.source.url).hostname==='www.formula1.com'&&Date.parse(a.source.publishedAt)<=Date.now()).sort((a,b)=>b.source.publishedAt.localeCompare(a.source.publishedAt))};
 const packages=rawPackages.packages.filter(p=>p.teamId===team&&upgrades.documents.some(d=>d.id===p.documentId&&d.hash===p.sourceHash&&d.round===p.round));
 const records:LivePageData['upgradeAnalysis']['records']={};
 if(wantUpgrade)for(const e of upgrades.entries.filter(e=>e.teamId===team&&upgrades.documents.some(d=>d.id===e.documentId&&d.hash===e.sourceHash))){
  for(const model of ['codex-reviewed','gpt-6-luna','@cf/qwen/qwen3-30b-a3b-fp8']){
   const key=await hash(JSON.stringify({model,prompt:'upgrade-effects-v1',id:e.id,documentId:e.documentId,sourceHash:e.sourceHash,teamId:e.teamId,round:e.round,part:e.part,location:e.location,page:e.page,title:e.title,changes:e.changes,purpose:e.purpose}));
   const r=await read<UpgradeAnalysisRecord|null>(`ai/upgrades/${key}.json`,null);
   if(r&&r.key===key&&r.entryId===e.id&&r.sourceHash===e.sourceHash&&r.review?.reviewer&&Number.isFinite(Date.parse(r.review.reviewedAt))&&r.review.outputHash===await hash(JSON.stringify(r.output))){records[e.id]=r;break;}
  }
 }
 let analysis:LivePageData['analysis']={state:'pending',analysis:null};
 if(path[0]==='championship')for(const model of ['codex-reviewed','gpt-6-luna','@cf/qwen/qwen3-30b-a3b-fp8']){const key=await hash([snapshot.hash,snapshot.prediction.modelVersion,model,'race-explanation-v2'].join(':'));const r=await read<LivePageData['analysis']['analysis']>('ai/'+key+'.json',null);if(r&&r.key===key&&r.model===model&&r.snapshotHash===snapshot.hash&&r.sourceId===snapshot.data.sourceId&&(model!=='codex-reviewed'||r.author==='Codex'&&r.modelVersion===snapshot.prediction.modelVersion&&r.simulations===snapshot.prediction.simulations&&r.review?.reviewer&&r.review.outputHash===await hash(JSON.stringify(r.output)))){analysis={state:'ready',analysis:r};break;}}
 return {result:{snapshot,stale:Date.now()-Date.parse(snapshot.data.fetchedAt)>7200000||!!status.error,error:status.error},upgrades,upgradeAnalysis:{state:'ready',records},packages,news,history,analysis,assistantEnabled:m.assistantEnabled,assistantInfo:null};
}
