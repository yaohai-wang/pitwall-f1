import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const data=JSON.parse(await readFile(new URL('data/live/upgrades.json',root),'utf8'));
const photos=JSON.parse(await readFile(new URL('src/config/technical-car-photos.json',root),'utf8'));
const {data:season}=JSON.parse(await readFile(new URL('data/live/snapshot.json',root),'utf8'));
const teams=new Set(season.constructors.map(c=>({red_bull:'red-bull',aston_martin:'aston-martin',rb:'racing-bulls',racing_bulls:'racing-bulls'}[c.Constructor.constructorId]??c.Constructor.constructorId.replaceAll('_','-'))));
assert.equal(data.schemaVersion,1);assert.equal(data.season,season.season);
assert.equal(data.checks.length,season.schedule.length);
const ids=new Set();
for(const d of data.documents){
 assert(!ids.has(d.id),'Duplicate document');ids.add(d.id);
 assert.equal(new URL(d.url).hostname,'www.fia.com');
 assert(season.schedule.some(r=>r.round===d.round));
 assert(d.localPath.startsWith('data/live/upgrade-sources/')&&!d.localPath.includes('..'));
 const bytes=await readFile(new URL(d.localPath,root));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),d.hash,'Saved source hash mismatch');
}
const entries=new Set();
for(const e of data.entries){
 assert(!entries.has(e.id),'Duplicate entry');entries.add(e.id);
 const d=data.documents.find(d=>d.id===e.documentId);assert(d,'Missing evidence document');
 assert.equal(e.round,d.round);assert(teams.has(e.teamId));assert.equal(e.gain,null);
 assert(Number.isInteger(e.page)&&e.page>0);assert(Number.isFinite(Date.parse(e.reviewedAt)));
 for(const key of ['title','changes','purpose'])for(const locale of ['zh','en'])assert(e[key][locale]?.trim(),`Missing ${locale} ${key}`);
 assert(['frontWing','floor','sidepod','rearWing','suspension','cooling','bodywork'].includes(e.part));
 const anchor=photos[e.teamId]?.anchors[e.location??e.part];
 assert(anchor,`Missing photo location for ${e.id}`);
 assert([anchor.x,anchor.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100),`Invalid photo coordinate for ${e.id}`);
}
for(const e of data.noUpdates){const d=data.documents.find(d=>d.id===e.documentId);assert(d&&d.round===e.round);assert(teams.has(e.teamId));assert(e.sourceHash&&e.page>0);assert(!data.entries.some(x=>x.teamId===e.teamId&&x.documentId===e.documentId&&x.sourceHash===e.sourceHash),'Contradictory no-update declaration');}
console.log(JSON.stringify({validated:true,races:data.checks.length,documents:data.documents.length,entries:data.entries.length,noUpdateDeclarations:data.noUpdates.length,pendingReview:data.documents.filter(d=>d.reviewedHash!==d.hash).length}));
