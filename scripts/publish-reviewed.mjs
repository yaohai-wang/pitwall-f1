/** Publish reviewed editorial data to the owner's site; never overwrites live results. */
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
for(const script of ['validate-upgrades.mjs','test-upgrade-ai.mjs','validate-news.mjs']){
 const r=spawnSync(process.execPath,['--experimental-strip-types',new URL(script,import.meta.url).pathname],{cwd:root,stdio:'inherit'});
 if(r.status!==0)throw Error('Publication stopped: validation failed');
}
const read=async name=>JSON.parse(await readFile(new URL('../data/live/'+name,import.meta.url),'utf8'));
const patch={};for(const name of ['news.json','upgrades.json','upgrade-packages.json'])patch[name]=await read(name);
for(const folder of ['ai','ai/upgrades'])for(const name of await readdir(new URL('../data/live/'+folder+'/',import.meta.url))){
 if(!/^[a-f0-9]{64}\.json$/.test(name))continue;
 const data=await read(folder+'/'+name);
 if(folder==='ai/upgrades'&&!data.review)continue;
 patch[folder+'/'+name]=data;
}
if(!process.argv.includes('--publish')){
 console.log(JSON.stringify({state:'validated_only',files:Object.keys(patch).length,articles:patch['news.json'].articles.length,entries:patch['upgrades.json'].entries.length}));
}else{
 const origin=process.env.F1_PUBLIC_ORIGIN??'https://f1.youkai-ou.com',token=process.env.F1_UPDATE_TOKEN;
 if(origin!=='https://f1.youkai-ou.com'||!token||token.length<32)throw Error('Publication is not configured');
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
 const old=await fetch(origin+'/api/maintenance',{headers,signal:AbortSignal.timeout(30000)});
 if(!old.ok)throw Error('Cannot read live revision: '+old.status);
 const current=await old.json();
 for(const doc of current.data['upgrades.json'].documents){
  const local=patch['upgrades.json'].documents.find(d=>d.id===doc.id);
  if(!local||local.hash!==doc.hash&&Date.parse(doc.fetchedAt)>=Date.parse(local.fetchedAt))throw Error('Newer cloud FIA evidence exists; synchronize and review it before publication');
 }
 const response=await fetch(origin+'/api/maintenance',{method:'POST',headers,body:JSON.stringify({expectedVersion:current.version,patch,reviewer:'Codex'}),signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error('Publication rejected: '+response.status+'; previous revision retained');
 const result=await response.json();
 console.log(JSON.stringify({state:'published',origin,version:result.version,updatedAt:result.updatedAt}));
}
