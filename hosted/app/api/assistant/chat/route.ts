import {randomUUID} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {enabled,resolvePage,retrieve,siteEvidence} from '@/lib/assistant/context';
import {getLiveSnapshot} from '@/lib/live/repository';
import {boundedJson,sameOrigin,session,verifyContext} from '@/lib/assistant/security';
import {generate} from '@/lib/assistant/model';
import type {Answer,Status} from '@/lib/assistant/types';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const state=globalThis as typeof globalThis&{assistantRequests?:Map<string,{at:number;ids:Set<string>}>};
const requests=state.assistantRequests??=new Map();
export async function POST(request:NextRequest){
 const requestId=randomUUID();const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
 if(!enabled())return json({requestId,status:'not_configured'},503);
 if(!sameOrigin(request)||!request.headers.get('origin')||!request.headers.get('content-type')?.startsWith('application/json'))return json({requestId,status:'out_of_scope'},403);
 let body:Record<string,unknown>,ticket:ReturnType<typeof verifyContext>;
 try{
  body=await boundedJson(request);
  if(Object.keys(body).some(k=>!['message','contextId','requestId'].includes(k))||typeof body.message!=='string'||!body.message.trim()||body.message.length>1200||typeof body.contextId!=='string'||typeof body.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(body.requestId))throw Error('invalid_request');
  ticket=verifyContext(body.contextId,session(request));
 }catch{return json({requestId,status:'out_of_scope'},400);}
 if(ticket.scope==='site_only'&&process.env.ASSISTANT_SITE_ENABLED!=='true')return json({requestId,status:'out_of_scope'},403);
 const snapshot=await getLiveSnapshot();if(!snapshot)return json({requestId,status:'unavailable'},503);
 const context=await resolvePage(ticket.pageId,snapshot.snapshot);
 if(!context||context.version!==ticket.version||context.snapshotId!==ticket.snapshotId)return json({requestId,status:'data_stale'},409);
 const sid=session(request),now=Date.now();for(const [id,value] of requests)if(now-value.at>60000)requests.delete(id);
 const rate=requests.get(sid)??{at:now,ids:new Set<string>()};
 if(rate.ids.size>=6||rate.ids.has(body.requestId as string)||requests.size>=500)return json({requestId,status:'rate_limited'},429);
 rate.ids.add(body.requestId as string);requests.set(sid,rate);
 const {sources:pageSources,...info}=context;
 const corpus=ticket.scope==='page_only'?pageSources:await siteEvidence(snapshot.snapshot,context.locale);
 const evidence=retrieve(body.message as string,corpus,ticket.scope==='page_only');
 const answer:Answer={requestId,status:'insufficient_evidence',answer:'',effectiveScope:ticket.scope,context:info,sources:[],dataAsOf:context.dataAsOf,warnings:[]};
 if(evidence.length<pageSources.length)answer.warnings.push(context.locale==='zh'?'本次只参考最相关的部分资料。':'Only the most relevant evidence is included.');
 if(snapshot.stale)answer.warnings.push(context.locale==='zh'?'参考已保存快照，不能确认实时状态。':'Uses a saved snapshot; live status is not confirmed.');
 if(!evidence.length)return json(answer);
 if(snapshot.stale&&/(现在|实时|最新|\blive\b|\blatest\b|right now)/i.test(body.message as string)){answer.status='data_stale';return json(answer);}
 // Explicit season constraints do not silently fall back to this year's data.
 if((body.message as string).match(/\b20\d{2}\b/g)?.some(y=>Number(y)!==snapshot.snapshot.data.season))return json(answer);
 if(/^(他|他们|那场|那个|him|them|that race)[？?。.! ]*$/i.test((body.message as string).trim())){answer.status='needs_clarification';return json(answer);}
 try{
  const output=await generate(body.message as string,evidence,context.locale,request.signal);
  answer.status=output.status;answer.answer=output.answer;answer.sources=evidence.filter(e=>output.sourceIds.includes(e.id));
 }catch(error){const reason=(error as Error).message;answer.status=(['not_configured','daily_limit','rate_limited'].includes(reason)?reason:'unavailable') as Status;}
 // Recheck the authority after the potentially slow model call. Revoked/versioned content cannot leak via in-flight responses.
 const latest=await getLiveSnapshot(),fresh=latest&&await resolvePage(ticket.pageId,latest.snapshot);
 const currentSources=latest&&(ticket.scope==='site_only'?await siteEvidence(latest.snapshot,context.locale):fresh?.sources);
 if(!currentSources||evidence.some(e=>!currentSources.some(s=>s.id===e.id&&s.version===e.version&&s.url===e.url)))return json({requestId,status:'data_stale'},409);
 if(!enabled()||!fresh||fresh.version!==ticket.version||(ticket.scope==='site_only'&&process.env.ASSISTANT_SITE_ENABLED!=='true'))return json({requestId,status:'data_stale'},409);
 console.info(JSON.stringify({event:'assistant',requestId,status:answer.status,sourceIds:answer.sources.map(s=>s.id)}));
 return json(answer);
}
