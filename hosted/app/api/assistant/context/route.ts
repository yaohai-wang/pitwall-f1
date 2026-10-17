import {randomBytes} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {getLiveSnapshot} from '@/lib/live/repository';
import {configured,enabled,resolvePage} from '@/lib/assistant/context';
import {cookieName,sameOrigin,session,signContext} from '@/lib/assistant/security';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const fail=(status:string,code:number)=>NextResponse.json({status},{status:code,headers:{'Cache-Control':'no-store'}});
 if(!enabled())return fail('not_configured',503);
 if(!sameOrigin(request))return fail('out_of_scope',403);
 const params=request.nextUrl.searchParams,pageId=params.get('pageId')??'',scope=params.get('scope')??'page_only';
 if(scope!=='page_only'&&!(scope==='site_only'&&process.env.ASSISTANT_SITE_ENABLED==='true'))return fail('out_of_scope',403);
 const snapshot=await getLiveSnapshot();if(!snapshot)return fail('unavailable',503);
 const context=await resolvePage(pageId,snapshot.snapshot);if(!context)return fail('out_of_scope',404);
 if(params.get('version')!==context.version)return fail('data_stale',409);
 const sid=session(request)||randomBytes(24).toString('hex');
 const {sources,...info}=context;void sources;
 const response=NextResponse.json({...info,contextId:signContext(context,sid,scope),scopes:process.env.ASSISTANT_SITE_ENABLED==='true'?['page_only','site_only']:['page_only'],configured:configured(),live:false},{headers:{'Cache-Control':'no-store'}});
 response.cookies.set(cookieName,sid,{httpOnly:true,sameSite:'strict',secure:request.nextUrl.protocol==='https:',path:'/api/assistant',maxAge:3600});return response;
}
