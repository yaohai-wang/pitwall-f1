import {LEGACY_AI_MODEL} from '../src/lib/ai/config.mjs';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {upgradeAnalysisKey,validateUpgradeAnalysis,analysisOutputHash,isReviewedAnalysis} from '../src/lib/live/upgrade-analysis.ts';
import {upgradePayload} from './sync-upgrade-ai.mjs';
const data=JSON.parse(await readFile('data/live/upgrades.json','utf8')),e=data.entries[0];
const dir='data/live/ai/upgrades/',record=JSON.parse(await readFile(dir+upgradeAnalysisKey(e,LEGACY_AI_MODEL)+'.json','utf8'));
assert(isReviewedAnalysis(record));assert.deepEqual(validateUpgradeAnalysis(record.output,e),record.output);
assert.notEqual(upgradeAnalysisKey(e),upgradeAnalysisKey({...e,sourceHash:'revised'}));
assert.notEqual(upgradeAnalysisKey(e),upgradeAnalysisKey({...e,purpose:{...e.purpose,zh:'corrected'}}));
assert.throws(()=>validateUpgradeAnalysis({...record.output,entryId:'other'},e));
assert.throws(()=>validateUpgradeAnalysis({...record.output,sourceIds:['invented']},e));
assert.throws(()=>validateUpgradeAnalysis({...record.output,effect:{zh:'快零点几秒 0.3',en:'Faster by 0.3 seconds'}},e));
assert.throws(()=>validateUpgradeAnalysis({...record.output,effect:{zh:'必然更快',en:'Guaranteed improvement'}},e));
const changed=structuredClone(record);changed.output.summary.zh+='。';assert(!isReviewedAnalysis(changed));
assert(!isReviewedAnalysis({...record,review:undefined}));
assert.equal(upgradePayload([e]).max_tokens,3200);
assert.equal(analysisOutputHash(record.output),record.review.outputHash);
let count=0;for(const file of await readdir(dir)){if(!/^[a-f0-9]{64}\.json$/.test(file))continue;const r=JSON.parse(await readFile(dir+file,'utf8')),entry=data.entries.find(e=>e.id===r.entryId);if(entry){validateUpgradeAnalysis(r.output,entry);assert(isReviewedAnalysis(r));count++;}}
const packages=JSON.parse(await readFile('data/live/upgrade-packages.json','utf8')).packages;
const season=JSON.parse(await readFile('data/live/snapshot.json','utf8'));
assert.equal(new Set(packages.map(p=>p.teamId+'-'+p.round)).size,data.documents.length*season.data.constructors.length);
for(const p of packages){assert(data.documents.some(d=>d.id===p.documentId&&d.hash===p.sourceHash&&d.round===p.round));assert(p.pages.length);assert(p.analysis.summary.zh&&p.analysis.summary.en);if(p.status==='no-updates')assert(data.noUpdates.some(n=>n.round===p.round&&n.teamId===p.teamId&&n.sourceHash===p.sourceHash));else assert(p.analysis.effects.length);}
console.log(`Validated ${count} reviewed item analyses and ${packages.length} race/team packages; changed evidence, edited content, invented IDs, numeric gains and unreviewed output are rejected. No network calls.`);
