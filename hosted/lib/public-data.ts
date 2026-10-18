import {database,seedManifest,seedVersion} from './storage';
import {env} from 'cloudflare:workers';
export const publicKey=(key:string)=>['snapshot.json','status.json','news.json','upgrades.json','upgrade-packages.json','history.json','fia-candidates.json'].includes(key)||/^ai\/(upgrades\/)?[a-f0-9]{64}\.json$/.test(key);
export async function currentManifest(){const p=await database().prepare('SELECT p.version,p.manifest,p.created_at FROM live_pointer l JOIN publications p ON p.version=l.version WHERE l.id=?').bind('live').first<{version:string;manifest:string;created_at:string}>();return p?{version:p.version,manifest:JSON.parse(p.manifest) as Record<string,string>,updatedAt:p.created_at}:{version:seedVersion,manifest:seedManifest as Record<string,string>,updatedAt:null};}
const seeds=new Set(Object.values(seedManifest));
export async function publicData(request:Request){
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const u=new URL(request.url),current=await currentManifest();
 if(u.pathname==='/api/data-version')return Response.json({version:current.version,updatedAt:current.updatedAt},{headers:{'Cache-Control':'no-store'}});
 if(u.pathname==='/api/public/manifest')return Response.json({version:current.version,assistantEnabled:env.ASSISTANT_ENABLED==='true',files:Object.fromEntries(Object.entries(current.manifest).filter(([k])=>publicKey(k)).map(([key,hash])=>[key,{hash,url:seeds.has(hash)?'/seed/'+hash+'.json':'/api/public/blob/'+hash}]))},{headers:{'Cache-Control':'no-store'}});
 const hash=u.pathname.split('/').at(-1)!;
 if(!/^[a-f0-9]{64}$/.test(hash)||!Object.entries(current.manifest).some(([k,h])=>h===hash&&publicKey(k)))return new Response('Not found',{status:404});
 const row=await database().prepare('SELECT body FROM data_blobs WHERE hash=?').bind(hash).first<{body:string}>();
 return row?new Response(request.method==='HEAD'?null:row.body,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}}):new Response('Not found',{status:404});
}
