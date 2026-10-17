import 'server-only';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import type {NextRequest} from 'next/server';
import type {PageContext,Scope} from './types';
const g=globalThis as typeof globalThis&{pitwallAssistantSecret?:Buffer};
const secret=g.pitwallAssistantSecret??=randomBytes(32);
export const cookieName='pitwall-assistant';
export function sameOrigin(request:NextRequest){
 const origin=request.headers.get('origin');
 const allowed=process.env.ASSISTANT_ORIGIN??'http://127.0.0.1:3000';
 try{return (!origin||origin===new URL(allowed).origin)&&request.headers.get('host')===new URL(allowed).host&&request.headers.get('sec-fetch-site')!=='cross-site';}catch{return false;}
}
export const session=(request:NextRequest)=>request.cookies.get(cookieName)?.value??'';
export function signContext(context:PageContext,sid:string,scope:Scope){
 const payload=Buffer.from(JSON.stringify({pageId:context.pageId,version:context.version,snapshotId:context.snapshotId,scope,sid,expires:Date.now()+15*60*1000})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
export function verifyContext(token:string,sid:string){
 if(!sid||token.length>4000)throw Error('invalid_context');
 const [payload,signature,...extra]=token.split('.');if(extra.length||!payload||!signature)throw Error('invalid_context');
 const expected=createHmac('sha256',secret).update(payload).digest();const received=Buffer.from(signature,'base64url');
 if(expected.length!==received.length||!timingSafeEqual(expected,received))throw Error('invalid_context');
 const value=JSON.parse(Buffer.from(payload,'base64url').toString()) as {pageId:string;version:string;snapshotId:string;scope:Scope;sid:string;expires:number};
 if(!['page_only','site_only','web'].includes(value.scope)||!Number.isFinite(value.expires)||value.sid!==sid||value.expires<Date.now())throw Error('invalid_context');return value;
}
export async function boundedJson(request:Request){
 const reader=request.body?.getReader();if(!reader)throw Error('invalid_request');let length=0;const chunks=[];
 while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>8192){await reader.cancel();throw Error('input_limit');}chunks.push(value);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string,unknown>;
}
