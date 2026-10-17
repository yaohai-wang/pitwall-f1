import 'server-only';
import {openAIConfigured} from '../ai/config.mjs';
import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {mkdir,open,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import type {Evidence} from './types';

export const webEnabled=()=>process.env.ASSISTANT_WEB_ENABLED==='true';
const legacyWebConfigured=()=>webEnabled()&&!!process.env.TAVILY_API_KEY?.trim()&&process.env.TAVILY_FREE_PLAN_CONFIRMED==='true';
export const webConfigured=()=>webEnabled()&&openAIConfigured();
const root=()=>path.join(process.cwd(),'data/live/ai');
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const save=async(file:string,value:unknown)=>{await writeFile(file+'.tmp',JSON.stringify(value));await rename(file+'.tmp',file);};

// URLs are citations only. Never fetch user-supplied URLs or search-result URLs
// from this server: all outbound search traffic goes to the fixed provider API.
export function publicWebUrl(value:unknown):string|null {
 if(typeof value!=='string'||value.length>2048)return null;
 try {
  const u=new URL(value),host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443')||!host.includes('.')||isIP(host)||host.includes(':')||/(^|\.)(localhost|local|internal|test|invalid|example|onion)$/.test(host))return null;
  if(['example.com','example.net','example.org'].some(d=>host===d||host.endsWith('.'+d)))return null;
  u.hash='';return u.href;
 }catch{return null;}
}

const clean=(value:unknown,max:number)=>typeof value==='string'?value.replace(/<[^>]*>/g,' ').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,max):'';
export function searchEvidence(value:unknown,searchedAt:string):Evidence[] {
 if(!value||typeof value!=='object'||!Array.isArray((value as {results?:unknown}).results))throw Error('web_unavailable');
 const seen=new Set<string>(),sources:Evidence[]=[];
 for(const row of (value as {results:unknown[]}).results.slice(0,20)){
  if(!row||typeof row!=='object')continue;
  const item=row as Record<string,unknown>,url=publicWebUrl(item.url),text=clean(item.content,2400),title=clean(item.title,180);
  if(!url||!title||!text||seen.has(url))continue;
  seen.add(url);
  const published=typeof item.published_date==='string'?Date.parse(item.published_date):NaN;
  const publishedAt=Number.isFinite(published)&&published<=Date.parse(searchedAt)?new Date(published).toISOString():undefined;
  const source={title,url,text,dataAsOf:publishedAt??'',kind:'web' as const,publishedAt,retrievedAt:searchedAt,publisher:new URL(url).hostname};
  sources.push({...source,id:'web-'+hash(url).slice(0,16),version:hash(source)});
  if(sources.length===6)break;
 }
 return sources;
}

// One basic search per question. No domain allowlist, answer generation,
// extraction/crawling add-ons, auto-upgrades, retries or paid fallback.
export function searchPayload(question:string,pageTitle:string){
 const contextual=/(本页|这支车队|这位车手|该队|他们|this team|this driver|this page|\bthey\b)/i.test(question)?pageTitle.slice(0,60)+' ':'';
 const query=`Formula 1 F1 ${contextual}${question.trim()}`.slice(0,400);
 return {query,topic:'general',search_depth:'basic',auto_parameters:false,max_results:6,include_answer:false,include_raw_content:false,include_images:false,include_published_date:true};
}

async function boundedResponse(response:Response){
 if(!response.body)throw Error('web_unavailable');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>262144)throw Error('web_unavailable');chunks.push(value);}}
 finally{await reader.cancel();reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

export async function searchWeb(question:string,pageTitle:string,signal:AbortSignal){
 if(!legacyWebConfigured())throw Error('web_not_configured');
 signal.throwIfAborted();
 const dir=root();await mkdir(dir,{recursive:true});
 // Do not spend search credits if the shared model budget is already exhausted.
 const day=new Date().toISOString().slice(0,10),month=day.slice(0,7);
 try{
  const ai=JSON.parse(await readFile(path.join(dir,'budget.json'),'utf8'));
  if(!ai||typeof ai!=='object'||!/^\d{4}-\d{2}-\d{2}$/.test(ai.day)||!Number.isInteger(ai.attempts)||ai.attempts<0||typeof ai.blocked!=='boolean')throw Error('web_unavailable');
  if(ai.day===day&&(ai.blocked||ai.attempts>=8))throw Error('daily_limit');
 }catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
 let lock;
 try{lock=await open(path.join(dir,'web-search.lock'),'wx');}catch{throw Error('rate_limited');}
 try{
  const file=path.join(dir,'web-search-budget.json');
  let saved:{day:string;month:string;daily:number;monthly:number;blockedDay?:string;blockedMonth?:string}|undefined;
  try{saved=JSON.parse(await readFile(file,'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw Error('web_unavailable');}
  if(saved!==undefined&&(!saved||typeof saved!=='object'||!Number.isInteger(saved.daily)||saved.daily<0||!Number.isInteger(saved.monthly)||saved.monthly<saved.daily||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)||saved.month!==saved.day.slice(0,7)))throw Error('web_unavailable');
  const budget={day,month,daily:saved?.day===day?saved.daily:0,monthly:saved?.month===month?saved.monthly:0,blockedDay:saved?.blockedDay,blockedMonth:saved?.blockedMonth};
  if(budget.daily>=8||budget.monthly>=240||budget.blockedDay===day||budget.blockedMonth===month)throw Error('web_limit');
  signal.throwIfAborted();budget.daily++;budget.monthly++;await save(file,budget);
  const payload=searchPayload(question,pageTitle);
  const response=await fetch('https://api.tavily.com/search',{method:'POST',redirect:'error',cache:'no-store',headers:{Authorization:`Bearer ${process.env.TAVILY_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
  if(!response.ok){
   if([401,403,429,432,433].includes(response.status)){budget.blockedDay=day;if([432,433].includes(response.status))budget.blockedMonth=month;await save(file,budget);}
   throw Error([429,432,433].includes(response.status)?'web_limit':[401,403].includes(response.status)?'web_not_configured':'web_unavailable');
  }
  const raw=await boundedResponse(response),searchedAt=new Date().toISOString();
  return {sources:searchEvidence(raw,searchedAt),search:{provider:'Tavily' as const,query:payload.query,searchedAt}};
 }finally{await lock.close();await unlink(path.join(dir,'web-search.lock'));}
}
