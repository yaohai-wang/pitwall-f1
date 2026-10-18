import {randomBytes} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {assistantSnapshot} from '@/lib/assistant/snapshot';
import {configured,enabled,resolveAssistantPage} from '@/lib/assistant/context';
import {webEnabled,webConfigured} from '@/lib/assistant/web';
import type {Scope} from '@/lib/assistant/types';
import {cookieName,sameOrigin,session,signContext} from '@/lib/assistant/security';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const fail=(status:string,code:number)=>NextResponse.json({status},{status:code,headers:{'Cache-Control':'no-store'}});
 if(!enabled())return fail('not_configured',503);
 if(!sameOrigin(request))return fail('out_of_scope',403);
 const params=request.nextUrl.searchParams,pageId=params.get('pageId')??'',scope=params.get('scope')??'page_only';
 if(scope!=='page_only'&&!(scope==='site_only'&&process.env.ASSISTANT_SITE_ENABLED==='true')&&!(scope==='web'&&webEnabled()))return fail('out_of_scope',403);
 const snapshot=await assistantSnapshot(pageId);if(!snapshot)return fail('unavailable',503);
 const context=await resolveAssistantPage(pageId,snapshot.snapshot);if(!context)return fail('out_of_scope',404);
 if(context.webOnly&&scope!=='web')return fail('out_of_scope',403);
 if(params.get('version')!==context.version)return fail('data_stale',409);
 const sid=session(request)||randomBytes(24).toString('hex');
 const {sources,...info}=context;void sources;
 const scopes:Scope[]=context.webOnly?[]:['page_only',...(process.env.ASSISTANT_SITE_ENABLED==='true'?['site_only' as const]:[])];
 if(webEnabled())scopes.push('web');
 const response=NextResponse.json({...info,contextId:signContext(context,sid,scope as Scope),scopes,configured:configured(),webConfigured:webConfigured(),live:false},{headers:{'Cache-Control':'no-store'}});
 response.cookies.set(cookieName,sid,{httpOnly:true,sameSite:'strict',secure:request.nextUrl.protocol==='https:',path:'/api/assistant',maxAge:3600});return response;
}
