import {current} from '@/lib/storage';
export const dynamic='force-dynamic';
export async function GET(){try{const {version,updatedAt}=await current();return Response.json({version,updatedAt},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'unavailable'},{status:503});}}
