import {createHash} from 'node:crypto';
// Version-bound, hash-verified reads avoid one large production invocation.
export async function readMaintenance(origin,headers,fetchImpl=fetch){
 const read=async path=>{const r=await fetchImpl(origin+path,{headers,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('maintenance_read_'+r.status);return r.json();};
 const current=await read('/api/maintenance');if(current.data)return current;
 if(!current.version||!current.manifest)throw Error('invalid_manifest');
 const data={};for(const [key,hash] of Object.entries(current.manifest)){
  let offset=0,body='';do{const part=await read('/api/maintenance?'+new URLSearchParams({file:key,version:current.version,offset:String(offset)}));if(part.version!==current.version||part.key!==key||typeof part.chunk!=='string'||part.nextOffset!==null&&(!Number.isInteger(part.nextOffset)||part.nextOffset<=offset))throw Error('invalid_chunk');body+=part.chunk;if(body.length>2500000)throw Error('file_too_large');offset=part.nextOffset;}while(offset!==null);
  if(createHash('sha256').update(body).digest('hex')!==hash)throw Error('file_integrity');data[key]=JSON.parse(body);
 }
 const latest=await read('/api/maintenance?summary=1');if(latest.version!==current.version)throw Error('source_revision_conflict');return {...current,data};
}
