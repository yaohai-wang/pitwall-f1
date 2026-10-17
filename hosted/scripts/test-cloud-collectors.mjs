import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {collect} from '../lib/cloud-collectors.mjs';
const seed=JSON.parse(await readFile(new URL('../data/initial-data.json',import.meta.url),'utf8'));
const saved=JSON.stringify(seed);
// Network failure must never erase published records or consume AI calls.
let calls=0;globalThis.fetch=async()=>{calls++;throw Error('offline');};
const news=await collect('news',seed);
assert.deepEqual(news['news.json'].articles,seed['news.json'].articles);
assert.equal(news['news.json'].status,'error');
const upgrades=await collect('upgrades',seed);
assert.deepEqual(upgrades['upgrades.json'].entries,seed['upgrades.json'].entries);
assert.deepEqual(upgrades['upgrades.json'].documents,seed['upgrades.json'].documents);
assert(upgrades['upgrades.json'].checks.every(c=>c.status==='error'));
await assert.rejects(()=>collect('races',seed),/offline/);
assert.equal(JSON.stringify(seed),saved);
assert.deepEqual(news['ai/budget.json'],seed['ai/budget.json']);
assert(calls===3);
console.log(JSON.stringify({passed:true,checks:7,networkFailureRetainsHistory:true,aiCalls:0}));
