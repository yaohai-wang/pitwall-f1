import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {createResumableSha256} from '../hosted/lib/sha256-state-core.ts';
import {readFile,writeFile} from 'node:fs/promises';
const module=new WebAssembly.Module(await readFile('hosted/vendor/hash-wasm/sha256.wasm'));
const {newHashState,updateHash,finishHash}=createResumableSha256(module);
const tests=[Buffer.from(''),Buffer.from('abc'),Buffer.from('中文 🏎️ '.repeat(10000)),randomBytes(55),randomBytes(56),randomBytes(63),randomBytes(64),randomBytes(65),randomBytes(500000)];
const source=JSON.parse(await readFile('tmp/deploy/online-source.json','utf8'));tests.push(Buffer.from(JSON.stringify(source.data['snapshot.json'])));
let checks=0;for(const body of tests)for(const size of [1,63,64,127,16384]){let state=newHashState();for(let offset=0;offset<body.length;offset+=size){updateHash(state,body.subarray(offset,offset+size));if(offset%16384===0)state=JSON.parse(JSON.stringify(state));}assert.equal(finishHash(state),createHash('sha256').update(body).digest('hex'));checks++;}
await writeFile('docs/validation/sha256-state-2026-10-18.json',JSON.stringify({checks,passed:true,covered:['empty','known vector','Unicode','padding boundaries','random data','production snapshot','serialized continuation']}));console.log(JSON.stringify({checks,passed:true}));
