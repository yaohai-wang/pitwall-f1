import {createHash} from 'node:crypto';
import {database} from '@/lib/storage';
// D1 survives isolate changes. Hash the address; never persist the raw address.
export async function allowRequest(sid:string,address:string,requestId:string){
 const window=Math.floor(Date.now()/60000),db=database();
 const ip=createHash('sha256').update(address).digest('hex');
 const results=await db.batch([
  db.prepare('DELETE FROM assistant_rate WHERE window<?').bind(window-2),
  db.prepare('DELETE FROM assistant_requests WHERE expires<?').bind(Date.now()),
  db.prepare('INSERT OR IGNORE INTO assistant_requests(id,expires) VALUES(?,?)').bind(sid+':'+requestId,Date.now()+15*60*1000),
  ...['session:'+sid,'ip:'+ip].map(key=>db.prepare('INSERT INTO assistant_rate(key,window,count) VALUES(?,?,1) ON CONFLICT(key,window) DO UPDATE SET count=count+1 WHERE count<6 RETURNING count').bind(key,window))
 ]);
 return results[2].meta.changes===1&&results.slice(3).every(r=>r.results.length===1);
}
