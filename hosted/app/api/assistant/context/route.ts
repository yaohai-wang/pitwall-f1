import {randomBytes} from 'node:crypto';
import {assistantMetadata} from '@/lib/assistant/metadata';
import {configured,enabled} from '@/lib/assistant/context';
import {webEnabled,webConfigured} from '@/lib/assistant/web';
import type {Scope} from '@/lib/assistant/types';
import {cookieName,sameOrigin,session,signContext} from '@/lib/assistant/security';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const fail=(status:string,code:number)=>Response.json({status},{status:code,headers:{'Cache-Control':'no-store'}});
 if(!enabled())return fail('not_configured',503);
 if(!sameOrigin(request))return fail('out_of_scope',403);
 const params=new URL(request.url).searchParams,pageId=params.get('pageId')??'',scope=params.get('scope')??'page_only';
 if(scope!=='page_only'&&!(scope==='site_only'&&process.env.ASSISTANT_SITE_ENABLED==='true')&&!(scope==='web'&&webEnabled()))return fail('out_of_scope',403);
 const context=await assistantMetadata(pageId);if(!context)return fail('out_of_scope',404);
 if(context.webOnly&&scope!=='web')return fail('out_of_scope',403);
 if(params.get('version')!==context.version)return fail('data_stale',409);
 const sid=session(request)||randomBytes(24).toString('hex');
 const {sources,...info}=context;void sources;
 const scopes:Scope[]=context.webOnly?[]:['page_only',...(process.env.ASSISTANT_SITE_ENABLED==='true'?['site_only' as const]:[])];
 if(webEnabled())scopes.push('web');
 const response=Response.json({...info,contextId:signContext(context,sid,scope as Scope),scopes,configured:configured(),webConfigured:webConfigured(),live:false},{headers:{'Cache-Control':'no-store'}});
 response.headers.append('Set-Cookie',`${cookieName}=${sid}; HttpOnly; SameSite=Strict; Path=/api/assistant; Max-Age=3600${new URL(request.url).protocol==='https:'?'; Secure':''}`);return response;
}
