import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {prepareModel,simulateBatch,finishPrediction,predict,backtest} from '../src/lib/live/model.ts';
import {predict as legacy} from './fixtures/model-v2-reference.ts';
const {data}=JSON.parse(await fs.readFile('data/live/snapshot.json','utf8'));
const p=prepareModel(data),b=backtest(data.races,20261013),whole=simulateBatch(p,64),parts=[simulateBatch(p,32),simulateBatch(p,32,20261013,32)],a=finishPrediction(p,[whole],b,'fixed'),split=finishPrediction(p,parts,b,'fixed');
assert.deepEqual(a,split);
const old=legacy(data,64);assert.deepEqual(a.drivers,old.drivers);assert.deepEqual(a.constructors,old.constructors);assert.deepEqual(a.backtest,old.backtest);assert.equal(a.unresolvedDrivers,old.unresolvedDrivers);assert.equal(a.unresolvedConstructors,old.unresolvedConstructors);
assert.throws(()=>finishPrediction(p,[parts[1]],b),/Incomplete/);
const perf=[];for(let run=0;run<10;run++){const before=process.cpuUsage();simulateBatch(p,32);perf.push(process.cpuUsage(before));}
const before=process.cpuUsage();const current=predict(data);console.log(JSON.stringify({checks:7,batch32CPUms:perf.map(x=>(x.user+x.system)/1000),localFullCPUms:Object.values(process.cpuUsage(before)).reduce((x,y)=>x+y,0)/1000,simulations:current.simulations,drivers:current.drivers.slice(0,2),constructors:current.constructors.slice(0,2)},null,2));
