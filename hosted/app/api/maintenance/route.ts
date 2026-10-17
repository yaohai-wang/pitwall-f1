import {authorized,boundedData} from '@/lib/admin';
import {loadCurrent,publish} from '@/lib/storage';
import {validatePublication} from '@/lib/validate-publication';

export async function GET(request:Request){
  if(!authorized(request))return new Response(null,{status:401});
  return Response.json(await loadCurrent(),{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:Request){
  if(!authorized(request))return new Response(null,{status:401});
  try{
    const body=await boundedData(request),old=await loadCurrent();
    if(body.expectedVersion!==old.version)return Response.json({error:'conflict'},{status:409});
    if(typeof body.reviewer!=='string'||body.reviewer.trim().length<2||body.reviewer.length>100)throw Error('reviewer_required');
    if(!body.patch||typeof body.patch!=='object'||Array.isArray(body.patch))throw Error('invalid_patch');
    // Editorial updates cannot overwrite race results, job status, or the shared AI budget.
    const allowed=(k:string)=>['news.json','upgrades.json','upgrade-packages.json'].includes(k)||/^ai\/(?:upgrades\/)?[a-f0-9]{64}\.json$/.test(k);
    if(Object.keys(body.patch).some(k=>!allowed(k)))throw Error('invalid_key');
    const data={...old.data,...body.patch};
    validatePublication(data,body.patch);
    return Response.json(await publish(data,old.version,body.reviewer),{headers:{'Cache-Control':'no-store'}});
  }catch(error){
    return Response.json({error:error instanceof Error&&error.message==='conflict'?'conflict':'invalid_publication'},{status:error instanceof Error&&error.message==='conflict'?409:422});
  }
}
