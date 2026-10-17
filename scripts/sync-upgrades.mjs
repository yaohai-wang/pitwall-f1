/** Discover FIA upgrade submissions for every race; preserve reviewed data. */
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),dir=new URL('data/live/',root);
const {data}=JSON.parse(await readFile(new URL('snapshot.json',dir),'utf8'));
const target=new URL('upgrades.json',dir);
let previous={schemaVersion:1,season:data.season,checkedAt:null,documents:[],entries:[],noUpdates:[],checks:[]};
try {previous=JSON.parse(await readFile(target,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(previous.season!==data.season)throw Error('Upgrade season mismatch');
async function request(url){const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r;}
const checks=[],documents=new Map(previous.documents.map(d=>[d.id,d]));
await mkdir(new URL('upgrade-sources/',dir),{recursive:true});
// Discover the actual event URLs from the official directory, not guessed PDF paths.
const indexUrl='https://www.fia.com/documents/formula-1';
let index='',indexError;
try{index=await(await request(indexUrl)).text();}catch(e){indexError=e.message;}
const options=[...index.matchAll(/<option value="([^"]*\/event\/[^\"]+)">([^<]+)<\/option>/g)];
const normalize=s=>s.toLowerCase().replace(/grand prix/g,'').replace(/[^a-z0-9]/g,'');
const now=new Date().toISOString();
for(const race of data.schedule){
 const check={round:race.round,raceName:race.raceName,checkedAt:now,status:'not-published'};
 try{
  if(indexError)throw Error(`FIA directory: ${indexError}`);
  const eventName=({'Bahrain Grand Prix in Malaysia':'Bahrain Grand Prix','Barcelona Grand Prix':'Barcelona-Catalunya Grand Prix'})[race.raceName]??race.raceName;
  const match=options.find(([, ,label])=>label===eventName)??(eventName==='Barcelona-Catalunya Grand Prix'?['','/documents/formula-1/event/Barcelona-Catalunya%20Grand%20Prix',eventName]:options.find(([, ,label])=>normalize(label)===normalize(eventName)));
  if(!match)throw Error('No matching event in FIA directory');
  const eventUrl=new URL(match[1],'https://www.fia.com').href;
  const html=await(await request(eventUrl)).text();
  if(!html.includes('document-row'))throw Error('Unrecognized FIA event page');
  const rows=[...html.matchAll(/<li class="document-row[^]*?<\/li>/g)].map(m=>m[0]);
  for(const row of rows){
   const href=row.match(/href="([^\"]+car_presentation_submissions[^\"]*\.pdf)"/i)?.[1];
   if(!href||!href.includes(String(data.season)))continue;
   const url=new URL(href,'https://www.fia.com').href;
   const response=await request(url),bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('Invalid PDF response');
   const hash=createHash('sha256').update(bytes).digest('hex');
   const id=`fia-${data.season}-r${race.round}-${createHash('sha256').update(url).digest('hex').slice(0,10)}`;
   const localPath=`data/live/upgrade-sources/${id}-${hash.slice(0,12)}.pdf`;
   await writeFile(new URL(localPath,root),bytes);
   const old=documents.get(id);
   documents.set(id,{...old,id,round:race.round,raceName:race.raceName,url,indexUrl:eventUrl,publishedLabel:row.match(/date-display-single">([^<]+)/)?.[1]??'',fetchedAt:now,hash,localPath});
   check.status='available';
  }
 }catch(e){check.status='error';check.error=e.message;}
 checks.push(check);console.log(`R${race.round} ${race.raceName}: ${check.status}${check.error?' — '+check.error:''}`);
}
const snapshot={...previous,checkedAt:now,documents:[...documents.values()].sort((a,b)=>Number(a.round)-Number(b.round)),checks};
await writeFile(new URL('upgrades.json.tmp',dir),JSON.stringify(snapshot,null,2)+'\n');
await rename(new URL('upgrades.json.tmp',dir),target);
console.log(JSON.stringify({documents:snapshot.documents.length,entries:snapshot.entries.length,errors:checks.filter(c=>c.status==='error').length}));
if(checks.some(c=>c.status==='error'))process.exitCode=1;
