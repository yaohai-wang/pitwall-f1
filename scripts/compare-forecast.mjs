import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
import {predict as oldPredict} from './fixtures/model-v2-reference.ts';
import {predict as newPredict,SIMULATIONS} from '../src/lib/live/model.ts';
const snapshot=JSON.parse(await fs.readFile('data/live/snapshot.json','utf8')),old=oldPredict(snapshot.data,50000,20261013),current=newPredict(snapshot.data),rows=[];
for(const category of ['drivers','constructors'])for(const r of current[category]){const before=old[category].find(x=>x.id===r.id);rows.push({category,id:r.id,name:r.name,old:{probability:before.probability,interval:before.interval,samplingError:before.samplingError},current:{probability:r.probability,interval:r.interval,samplingError:r.samplingError}});}
const report={snapshotHash:snapshot.hash,seed:current.seed,oldModel:old.modelVersion,newModel:current.modelVersion,oldSimulations:old.simulations,newSimulations:current.simulations,oldBacktest:old.backtest,newBacktest:current.backtest,rows};
await fs.writeFile('docs/validation/ui-refresh-pages-phase2/forecast-comparison.json',JSON.stringify(report,null,2));
const lines=['# 冠军模拟：同一快照对比 · 2026-10-18','','输入快照：`'+snapshot.hash+'`。随机种子 `20261013`。旧实现 50,000 次与新实现 '+SIMULATIONS.toLocaleString('en-US')+' 次；数值均为实际本地计算。','',`新频率分辨率 ${(100/SIMULATIONS).toFixed(4)} 个百分点。表中 ± 为二项频率标准误（1σ）；0/100% 的标准误公式结果为 0，不代表确定性。零次事件的近似 95% 上界为 3/N = ${(300/SIMULATIONS).toFixed(3)}%。90% 区间是最终积分区间，不是概率的置信区间。`,'','新版本用 32 位状态回绕修复旧 PRNG 长序列的浮点精度损失；强度、可靠性、计分和同分逻辑保持一致。64 次的逐项结果和分批合并已与旧实现完全对齐。新旧有限样本结果差异同时包含抽样数量变化和长序列修复，不能据此声称预测更准确。','','| 类别 / 对象 | 旧概率 ± 标准误 (%) | 新概率 ± 标准误 (%) | 旧 90% 积分区间 | 新 90% 积分区间 |','|---|---:|---:|---:|---:|'];
for(const r of rows)lines.push(`| ${r.category==='drivers'?'车手':'车队'} / ${r.name} | ${r.old.probability.toFixed(4)} ± ${r.old.samplingError.toFixed(4)} | ${r.current.probability.toFixed(4)} ± ${r.current.samplingError.toFixed(4)} | ${r.old.interval.join('–')} | ${r.current.interval.join('–')} |`);
await fs.writeFile('docs/FORECAST_FREE_COMPARISON_2026-10-18.md',lines.join('\n')+'\n');
// Keep the previous forecast as an immutable history record; never touch its attribution.
if(snapshot.prediction.modelVersion!==current.modelVersion)await fs.writeFile('data/live/history/'+snapshot.hash+'.json',JSON.stringify({hash:snapshot.hash,season:snapshot.data.season,round:snapshot.data.round,prediction:snapshot.prediction}));
snapshot.prediction=current;await fs.writeFile('data/live/snapshot.json',JSON.stringify(snapshot));
const archive=createHash('sha256').update(snapshot.hash+':'+current.modelVersion+':'+current.simulations).digest('hex');await fs.writeFile('data/live/history/'+archive+'.json',JSON.stringify({hash:snapshot.hash,season:snapshot.data.season,round:snapshot.data.round,prediction:current}));
console.log(JSON.stringify({snapshotHash:snapshot.hash,simulations:SIMULATIONS,rows:rows.length,backtestSame:JSON.stringify(old.backtest)===JSON.stringify(current.backtest)}));
