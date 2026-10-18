// Approved, public-only seed. Never include credentials, budgets, request logs or drafts.
import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await fs.readFile(new URL(p,root),'utf8')),data={};
for(const key of ['snapshot.json','status.json','news.json','news-candidates.json','upgrades.json','upgrade-packages.json'])data[key]=await read('data/live/'+key);
try{data['fia-candidates.json']=await read('data/live/fia-candidates.json');}catch(e){if(e.code!=='ENOENT')throw e;data['fia-candidates.json']={events:{}};}
data['history.json']=(await Promise.all((await fs.readdir(new URL('data/live/history/',root))).filter(x=>x.endsWith('.json')).map(x=>read('data/live/history/'+x)))).sort((a,b)=>b.prediction.generatedAt.localeCompare(a.prediction.generatedAt)).slice(0,10);
for(const folder of ['ai','ai/upgrades'])for(const name of await fs.readdir(new URL('data/live/'+folder+'/',root))){if(!/^[a-f0-9]{64}\.json$/.test(name))continue;const r=await read('data/live/'+folder+'/'+name);if(folder.endsWith('upgrades')&&(!r.review||r.review.outputHash!==createHash('sha256').update(JSON.stringify(r.output)).digest('hex')))continue;data[folder+'/'+name]=r;}
const manifest={};for(const [key,value] of Object.entries(data))manifest[key]=createHash('sha256').update(JSON.stringify(value)).digest('hex');
await fs.writeFile(new URL('hosted/data/initial-data.json',root),JSON.stringify(data));
await fs.writeFile(new URL('hosted/data/seed-bodies.ts',root),'// Generated approved seed bodies; decode only the requested file.\nexport default '+JSON.stringify(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,JSON.stringify(v)])))+';\n');await fs.writeFile(new URL('hosted/data/initial-manifest.json',root),JSON.stringify({manifest,version:createHash('sha256').update(JSON.stringify(manifest)).digest('hex')}));
const dir=new URL('hosted/dist/client/seed/',root);await fs.mkdir(dir,{recursive:true});
for(const [key,value] of Object.entries(data)){if(key==='news-candidates.json')continue;await fs.writeFile(new URL(manifest[key]+'.json',dir),JSON.stringify(value));}
console.log(JSON.stringify({state:'local_public_seed',files:Object.keys(data).length,version:createHash('sha256').update(JSON.stringify(manifest)).digest('hex')}));
