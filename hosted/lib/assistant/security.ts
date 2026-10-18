import 'server-only';
import {createHmac,timingSafeEqual} from 'node:crypto';
import type {PageContext,Scope} from './types';
const secret=()=>{const s=process.env.ASSISTANT_SIGNING_SECRET;if(!s||s.length<32)throw Error('not_configured');return s;};
export const cookieName='pitwall-assistant';
export function sameOrigin(request:Request){
 const origin=request.headers.get('origin');
 const allowed=process.env.ASSISTANT_ORIGIN??'http://127.0.0.1:3000';
 try{return (!origin||origin===new URL(allowed).origin)&&request.headers.get('host')===new URL(allowed).host&&request.headers.get('sec-fetch-site')!=='cross-site';}catch{return false;}
}
export const session=(request:Request)=>request.headers.get('cookie')?.split(';').map(value=>value.trim()).find(value=>value.startsWith(cookieName+'='))?.slice(cookieName.length+1)??'';
export function signContext(context:PageContext,sid:string,scope:Scope){
 const payload=Buffer.from(JSON.stringify({pageId:context.pageId,version:context.version,snapshotId:context.snapshotId,scope,sid,expires:Date.now()+15*60*1000})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret()).update(payload).digest('base64url');
}
export function verifyContext(token:string,sid:string){
 if(!sid||token.length>4000)throw Error('invalid_context');
 const [payload,signature,...extra]=token.split('.');if(extra.length||!payload||!signature)throw Error('invalid_context');
 const expected=createHmac('sha256',secret()).update(payload).digest();const received=Buffer.from(signature,'base64url');
 if(expected.length!==received.length||!timingSafeEqual(expected,received))throw Error('invalid_context');
 const value=JSON.parse(Buffer.from(payload,'base64url').toString()) as {pageId:string;version:string;snapshotId:string;scope:Scope;sid:string;expires:number};
 if(value.sid!==sid||value.expires<Date.now())throw Error('invalid_context');return value;
}
export async function boundedJson(request:Request){
 const reader=request.body?.getReader();if(!reader)throw Error('invalid_request');let length=0;const chunks=[];
 while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>8192){await reader.cancel();throw Error('input_limit');}chunks.push(value);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string,unknown>;
}
