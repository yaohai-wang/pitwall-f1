import {NextRequest,NextResponse} from 'next/server';
import {enabled,resolveAssistantPage} from '@/lib/assistant/context';
import {sameOrigin} from '@/lib/assistant/security';
import {assistantSnapshot} from '@/lib/assistant/snapshot';
// Browser-rendered pages obtain registered metadata without generating text.
// Context tickets are still separately signed and version checked on opening.
export async function GET(request:NextRequest){
 const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
 if(!enabled())return json({status:'not_configured'},503);
 if(!sameOrigin(request))return json({status:'out_of_scope'},403);
 const pageId=request.nextUrl.searchParams.get('pageId')??'';if(!/^\/(zh|en)\//.test(pageId))return json({status:'out_of_scope'},404);
 const saved=await assistantSnapshot(pageId);if(!saved)return json({status:'unavailable'},503);
 const context=await resolveAssistantPage(request.nextUrl.searchParams.get('pageId')??'',saved.snapshot);
 if(!context)return json({status:'out_of_scope'},404);
 const {sources,...info}=context;void sources;return json(info);
}
