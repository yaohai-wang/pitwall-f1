import {getLiveSnapshot} from '@/lib/live/repository';
export const dynamic='force-dynamic';
export async function GET(){const result=await getLiveSnapshot();if(!result)return Response.json({error:'data_unavailable'},{status:503});return Response.json(result,{headers:{'Cache-Control':'no-store'}});}
