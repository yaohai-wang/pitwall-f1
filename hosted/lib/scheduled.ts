import {loadCurrent,publish,acquireJob,releaseJob} from './storage';
import {collect} from './cloud-collectors.mjs';

export async function runCollector(kind:'news'|'races'|'upgrades'){
  const token=await acquireJob('collector',900);
  if(!token)return {state:'busy'};
  try{
    const old=await loadCurrent();
    try{
      const data=await collect(kind,old.data);
      const partial=kind==='news'?(data['news.json'] as {status:string}).status==='error':kind==='upgrades'?(data['upgrades.json'] as {checks:{status:string}[]}).checks.some(c=>c.status==='error'):false;
      const result=await publish(data,old.version,'Source collector (no editorial approval)');
      const state=partial?'partial':'complete';
      console.log(JSON.stringify({job:kind,state,version:result.version}));
      return {state,...result};
    }catch(error){
      // Last valid values stay intact. A conflict never rewinds another publication.
      if(error instanceof Error&&error.message==='conflict')return {state:'conflict'};
      const at=new Date().toISOString();
      if(kind==='races')await publish({...old.data,'status.json':{...(old.data['status.json'] as object),lastAttempt:at,error:'source_unavailable'}},old.version,'Source collector');
      console.error(JSON.stringify({job:kind,state:'failed'}));
      throw Error('collector_failed');
    }
  }finally{await releaseJob('collector',token);}
}
