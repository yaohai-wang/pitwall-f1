import {env} from 'cloudflare:workers';
import {createHash} from 'node:crypto';
import {cache} from 'react';
import seedBodies from '@/data/seed-bodies';
import initialManifest from '@/data/initial-manifest.json';
export type DataSet=Record<string,unknown>;
export const seed:DataSet=new Proxy({}, {get(_target,key:string){const text=(seedBodies as Record<string,string>)[key];return text===undefined?undefined:JSON.parse(text);}});
const allSeed=():DataSet=>Object.fromEntries(Object.entries(seedBodies).map(([k,v])=>[k,JSON.parse(v)]));
export const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const manifestFor=(data:DataSet)=>Object.fromEntries(Object.entries(data).map(([key,value])=>[key,digest(value)]));
export const seedVersion=initialManifest.version;
export const seedManifest=initialManifest.manifest;
export function database(){if(!env.DB)throw Error('Database unavailable');return env.DB;}
// Serve already validated JSON without parsing and re-serializing every record.
export async function currentJson(){
 const p=await database().prepare("SELECT p.version,p.manifest,p.created_at FROM live_pointer l JOIN publications p ON p.version=l.version WHERE l.id='live'").first<{version:string;manifest:string;created_at:string}>();
 const manifest:Record<string,string>=p?JSON.parse(p.manifest):seedManifest;
 const changed=Object.values(manifest).filter(h=>!Object.values(seedManifest).includes(h));
 const bodies=new Map<string,string>();
 if(changed.length){const rows=await database().prepare('SELECT hash,body FROM data_blobs WHERE hash IN (SELECT value FROM json_each(?))').bind(JSON.stringify(changed)).all<{hash:string;body:string}>();for(const r of rows.results)bodies.set(r.hash,r.body);}
 const entries=Object.entries(manifest).map(([key,hash])=>{const body=hash===(seedManifest as Record<string,string>)[key]?(seedBodies as Record<string,string>)[key]:bodies.get(hash);if(!body)throw Error('Incomplete publication');return JSON.stringify(key)+':'+body;});
 return '{"version":'+JSON.stringify(p?.version??seedVersion)+',"updatedAt":'+JSON.stringify(p?.created_at??null)+',"manifest":'+JSON.stringify(manifest)+',"data":{'+entries.join(',')+'}}';
}
export async function publishPatch(patch:DataSet,expectedVersion:string,reviewer:string){
 const db=database(),p=await db.prepare("SELECT p.version,p.manifest,p.created_at FROM live_pointer l JOIN publications p ON p.version=l.version WHERE l.id='live'").first<{version:string;manifest:string;created_at:string}>();
 if((p?.version??seedVersion)!==expectedVersion)throw Error('conflict');
 const manifest:Record<string,string>=p?JSON.parse(p.manifest):{...seedManifest},now=new Date().toISOString();
 for(const [key,value] of Object.entries(patch)){const body=JSON.stringify(value),hash=digest(value);if(Buffer.byteLength(body)>1500000)throw Error('dataset_too_large');if(manifest[key]!==hash){await db.prepare('INSERT OR IGNORE INTO data_blobs(hash,body,created_at) VALUES(?,?,?)').bind(hash,body,now).run();manifest[key]=hash;}}
 const version=digest(manifest);if(version===expectedVersion)return {version,updatedAt:p?.created_at??null};
 const r=await db.batch([db.prepare('INSERT OR IGNORE INTO publications(version,manifest,reviewer,created_at) VALUES(?,?,?,?)').bind(version,JSON.stringify(manifest),reviewer,now),db.prepare('INSERT INTO live_pointer(id,version) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version WHERE live_pointer.version=?').bind('live',version,expectedVersion)]);
 if(r[1].meta.changes!==1)throw Error('conflict');return {version,updatedAt:now};
}
export async function loadCurrent(){
 const db=database();
 const p=await db.prepare('SELECT p.version,p.manifest,p.created_at FROM live_pointer l JOIN publications p ON p.version=l.version WHERE l.id=?').bind('live').first<{version:string;manifest:string;created_at:string}>();
 if(!p)return {version:seedVersion,data:allSeed(),updatedAt:null as string|null};
 const rows=await db.prepare('SELECT j.key,b.body FROM json_each(?) j JOIN data_blobs b ON b.hash=j.value').bind(p.manifest).all<{key:string;body:string}>();
 const data:DataSet=Object.fromEntries(rows.results.map(r=>[r.key,JSON.parse(r.body)]));
 for(const [key,hash] of Object.entries(JSON.parse(p.manifest))){if(data[key]!==undefined)continue;if((seedManifest as Record<string,string>)[key]!==hash||seed[key]===undefined)throw Error('Incomplete publication');data[key]=structuredClone(seed[key]);}
 return {version:p.version,data,updatedAt:p.created_at};
}
export const current=cache(loadCurrent);
// Page/API readers only load their requested blob. Loading every editorial
// record for a context ticket wastes the Free request's CPU allowance.
export async function readFile(file:string,encoding?:string):Promise<string>{
 void encoding;const key=file.replaceAll('\\','/').split('data/live/').at(-1)!;
 if(key.startsWith('history/')){const history=JSON.parse(await readFile('history.json')) as {hash:string}[];const entry=history.find(x=>key==='history/'+x.hash+'.json');if(!entry)throw Error('Missing saved data');return JSON.stringify(entry);}
 const row=await database().prepare("SELECT json_extract(p.manifest,?) hash,b.body FROM live_pointer l JOIN publications p ON p.version=l.version LEFT JOIN data_blobs b ON b.hash=json_extract(p.manifest,?) WHERE l.id='live'").bind('$.'+JSON.stringify(key),'$.'+JSON.stringify(key)).first<{hash:string|null;body:string|null}>();
 if(row?.body)return row.body;
 const body=(seedBodies as Record<string,string>)[key];
 if(body&&(!row||row.hash===(seedManifest as Record<string,string>)[key]))return body;
 throw Error('Missing saved data');
}
export async function readdir(){return (JSON.parse(await readFile('history.json')) as {hash:string}[]).map(x=>x.hash+'.json');}
// Immutable revisions + compare-and-swap preserve newer writers and previous valid data.
export async function publish(data:DataSet,expectedVersion:string,reviewer:string){
 const old=await loadCurrent();if(old.version!==expectedVersion)throw Error('conflict');
 const manifest=manifestFor(data),version=digest(manifest),now=new Date().toISOString(),db=database();
 if(version===old.version&&old.updatedAt)return {version,updatedAt:old.updatedAt};
 const inserts=[];
 for(const [key,value] of Object.entries(data)){const body=JSON.stringify(value);if(new TextEncoder().encode(body).length>1500000)throw Error('dataset_too_large');inserts.push(db.prepare('INSERT OR IGNORE INTO data_blobs(hash,body,created_at) VALUES(?,?,?)').bind(manifest[key],body,now));}
 for(let i=0;i<inserts.length;i+=25)await db.batch(inserts.slice(i,i+25));
 const results=await db.batch([
 db.prepare('INSERT OR IGNORE INTO publications(version,manifest,reviewer,created_at) VALUES(?,?,?,?)').bind(version,JSON.stringify(manifest),reviewer,now),
 db.prepare('INSERT INTO live_pointer(id,version) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version WHERE live_pointer.version=?').bind('live',version,expectedVersion)]);
 if(results[1].meta.changes!==1)throw Error('conflict');return {version,updatedAt:now};
}
export async function acquireJob(name:string,seconds=600){const now=Math.floor(Date.now()/1000),token=crypto.randomUUID();const r=await database().prepare('INSERT INTO job_leases(name,token,expires) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE job_leases.expires<?').bind(name,token,now+seconds,now).run();return r.meta.changes===1?token:null;}
export async function releaseJob(name:string,token:string){await database().prepare('DELETE FROM job_leases WHERE name=? AND token=?').bind(name,token).run();}
