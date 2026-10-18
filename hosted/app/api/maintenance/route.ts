import {authorized,boundedData} from '@/lib/admin';
import {database,readMaintenanceChunk,publishPatch,publicationSnapshot,readFile,type DataSet} from '@/lib/storage';
import {currentManifest} from '@/lib/public-data';
import {validatePublication} from '@/lib/validate-publication';

export async function GET(request:Request){
  if(!authorized(request))return new Response(null,{status:401});
  const params=new URL(request.url).searchParams;
  if(params.has('file')){try{const offset=Number(params.get('offset')??0);if(!Number.isInteger(offset)||offset<0||offset>2500000)throw Error('invalid_offset');return Response.json(await readMaintenanceChunk(params.get('file')!,params.get('version')??'',offset),{headers:{'Cache-Control':'no-store'}});}catch(error){return Response.json({error:error instanceof Error?error.message:'unavailable'},{status:error instanceof Error&&error.message==='conflict'?409:422});}}
  if(new URL(request.url).searchParams.get('summary')==='1'){const current=await currentManifest();const failure=await database().prepare("SELECT run_id,error FROM pipeline_tasks WHERE state='failed' ORDER BY created_at DESC LIMIT 1").first();return Response.json({...current,failure},{headers:{'Cache-Control':'no-store'}});}
  return Response.json(await currentManifest(),{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:Request){
  if(!authorized(request))return new Response(null,{status:401});
  try{
    const body=await boundedData(request),old=await currentManifest();
    if(body.expectedVersion!==old.version)return Response.json({error:'conflict'},{status:409});
    if(typeof body.reviewer!=='string'||body.reviewer.trim().length<2||body.reviewer.length>100)throw Error('reviewer_required');
    if(!body.patch||typeof body.patch!=='object'||Array.isArray(body.patch))throw Error('invalid_patch');
    // Editorial updates cannot overwrite race results, job status, or the shared AI budget.
    const allowed=(k:string)=>['news.json','upgrades.json','upgrade-packages.json'].includes(k)||/^ai\/(?:upgrades\/)?[a-f0-9]{64}\.json$/.test(k);
    if(Object.keys(body.patch).some(k=>!allowed(k)))throw Error('invalid_key');
    const needed:string[]=[];
    if(body.patch['news.json'])needed.push('news-candidates.json');
    if(body.patch['upgrades.json']||body.patch['upgrade-packages.json']||Object.keys(body.patch).some(k=>k.startsWith('ai/upgrades/')))needed.push('upgrades.json');
    const data:DataSet={...body.patch,'snapshot.json':await publicationSnapshot()};for(const key of needed)if(!data[key])data[key]=JSON.parse(await readFile(key));
    validatePublication(data,body.patch);
    return Response.json(await publishPatch(body.patch,old.version,body.reviewer),{headers:{'Cache-Control':'no-store'}});
  }catch(error){
    return Response.json({error:error instanceof Error&&error.message==='conflict'?'conflict':'invalid_publication'},{status:error instanceof Error&&error.message==='conflict'?409:422});
  }
}
