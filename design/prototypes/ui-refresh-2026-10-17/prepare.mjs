// Read-only source adapter. No live sync, API call, or production-file write.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import ts from 'typescript';
const here=dirname(fileURLToPath(import.meta.url)), root=resolve(here,'../../..');
const read=p=>readFile(resolve(root,p),'utf8');
const json=async p=>JSON.parse(await read(p));
const slug=id=>({red_bull:'red-bull',aston_martin:'aston-martin',rb:'racing-bulls',racing_bulls:'racing-bulls'}[id]??id.replaceAll('_','-'));
// Reuse the repository's actual display translations and theme colors without DEMO stats.
const moduleFrom=async p=>{
 const source=(await read(p)).replace(/^import .*;\s*$/gm,'');
 const js=ts.transpile(source,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
 return import('data:text/javascript;base64,'+Buffer.from('const teamSlug='+slug.toString()+';\n'+js).toString('base64'));
};
const [snapshot,cars,portraits,locale,themes]=await Promise.all([json('data/live/snapshot.json'),json('src/config/official-assets.json'),json('src/config/driver-portraits.json'),moduleFrom('src/lib/live/locale.ts'),moduleFrom('src/config/team-themes.ts')]);
const d=snapshot.data;
const race=d.races.filter(r=>Number(r.season)===Number(d.season)&&r.Results?.some(x=>x.position==='1')).sort((a,b)=>Number(b.round)-Number(a.round))[0];
if(!race)throw Error('No verified race winner in current snapshot');
const winner=race.Results.find(x=>x.position==='1');
const teamId=slug(winner.Constructor.constructorId);
if(!cars[teamId]||!portraits[winner.Driver.driverId])throw Error('Missing official champion assets');
const teams=d.constructors.map(row=>{
 const id=slug(row.Constructor.constructorId),theme=themes.teams.find(t=>t.id===id);
 return {id,name:row.Constructor.name,zh:locale.teamName(id,'zh'),short:theme?.short??row.Constructor.name.slice(0,3).toUpperCase(),color:theme?.color??'#b4bdc7',base:theme?.base??'',rank:row.position,points:row.points,car:cars[id]};
});
const currentTeamDrivers=new Set(race.Results.filter(r=>slug(r.Constructor.constructorId)===teamId).map(r=>r.Driver.driverId));
const drivers=d.drivers.filter(row=>currentTeamDrivers.has(row.Driver.driverId)).map(row=>({...row.Driver,zh:locale.contenderName(row.Driver.driverId,row.Driver.familyName,'zh'),rank:row.position,points:row.points,wins:row.wins,podiums:d.races.filter(r=>Number(r.season)===Number(d.season)&&r.Results?.some(x=>x.Driver.driverId===row.Driver.driverId&&Number(x.position)<=3)).length,portrait:portraits[row.Driver.driverId]}));
const fixture={season:d.season,asOf:d.asOf,sourceUrls:d.sourceUrls,team:teams.find(t=>t.id===teamId),race:{name:race.raceName,zh:locale.raceName(race.raceName,'zh'),date:race.date,round:race.round,location:race.Circuit.Location.locality,url:race.url},winner:{...winner.Driver,zh:locale.contenderName(winner.Driver.driverId,winner.Driver.familyName,'zh'),portrait:portraits[winner.Driver.driverId]},teams,drivers};
await writeFile(resolve(here,'data.json'),JSON.stringify(fixture,null,2)+'\n');
// This baseline is checked again at delivery; excludes docs and prototype files.
const hashes={};
async function scan(dir){for(const entry of await readdir(resolve(root,dir),{withFileTypes:true})){const p=resolve(root,dir,entry.name);if(entry.isDirectory())await scan(relative(root,p));else if(entry.isFile())hashes[relative(root,p)]=createHash('sha256').update(await readFile(p)).digest('hex');}}
for(const dir of ['src','public','data'])await scan(dir);
for(const p of ['package.json','pnpm-lock.yaml','next.config.ts','AGENTS.md'])try{hashes[p]=createHash('sha256').update(await readFile(resolve(root,p))).digest('hex');}catch(e){if(e.code!=='ENOENT')throw e;}
try{await writeFile(resolve(here,'production-baseline.json'),JSON.stringify(hashes,null,2)+'\n',{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
console.log(`Prepared ${fixture.season} ${fixture.race.name}: ${fixture.winner.givenName} ${fixture.winner.familyName}; ${teams.length} teams. Production files only read.`);
