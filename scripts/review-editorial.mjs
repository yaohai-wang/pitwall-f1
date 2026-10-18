// Codex writes the input JSON itself after reading the sources. This command
// validates and signs that local work; it has no model or network capability.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {CODEX_EDITOR,commentaryKey,outputHash,validateAnalysis} from '../src/lib/live/editorial-record.mjs';
import {upgradeAnalysisKey,validateUpgradeAnalysis} from '../src/lib/live/upgrade-analysis.ts';
if(process.env.PAID_AI_DISABLED!=='1')throw Error('PAID_AI_DISABLED=1 required');
const [kind,inputFile]=process.argv.slice(2),input=JSON.parse(await readFile(inputFile,'utf8')),at=new Date().toISOString();
let record,folder;
if(kind==='race'){
 const prepared=JSON.parse(await readFile('data/live/daily-source.json','utf8')),snapshot=prepared.source.data['snapshot.json'];
 if(input.snapshotHash!==snapshot.hash)throw Error('wrong_online_snapshot');
 const output=validateAnalysis(input.output,snapshot.data.sourceId);
 record={key:commentaryKey(snapshot),model:CODEX_EDITOR,author:'Codex',promptVersion:'race-explanation-v2',snapshotHash:snapshot.hash,modelVersion:snapshot.prediction.modelVersion,simulations:snapshot.prediction.simulations,sourceId:snapshot.data.sourceId,generatedAt:at,output};folder='data/live/ai';
}else if(kind==='upgrade'){
 const upgrades=JSON.parse(await readFile('data/live/upgrades.json','utf8')),entry=upgrades.entries.find(e=>e.id===input.entryId);
 if(!entry||input.sourceHash!==entry.sourceHash)throw Error('wrong_source_hash');
 record={key:upgradeAnalysisKey(entry,CODEX_EDITOR),entryId:entry.id,sourceHash:entry.sourceHash,model:CODEX_EDITOR,promptVersion:'upgrade-effects-v1',generatedAt:at,output:validateUpgradeAnalysis(input.output,entry)};folder='data/live/ai/upgrades';
}else throw Error('Expected race or upgrade and a reviewed JSON input');
record.review={reviewer:'Codex',reviewedAt:at,outputHash:outputHash(record.output),note:'Codex 撰写并核对来源 / Written and source-checked by Codex'};
await mkdir(folder,{recursive:true});await writeFile(`${folder}/${record.key}.json`,JSON.stringify(record,null,2)+'\n');console.log(JSON.stringify({state:'reviewed',key:record.key,model:record.model}));
