// Read-only connection check. Never generates text, resets a budget, or prints credentials.
import {readFile} from 'node:fs/promises';
import {analysisKey,validateAnalysis} from './workers-ai.mjs';

import {LEGACY_AI_MODEL as AI_MODEL} from '../src/lib/ai/config.mjs';
export async function checkWorkersAI({env=process.env,request=fetch,now=new Date(),read=readFile}={}) {
  const account=env.CLOUDFLARE_ACCOUNT_ID,token=env.CLOUDFLARE_API_TOKEN;
  const day=now.toISOString().slice(0,10);
  const reset=new Date(`${day}T00:00:00Z`);reset.setUTCDate(reset.getUTCDate()+1);
  const report={provider:'Cloudflare Workers AI',model:AI_MODEL,configured:!!(account&&token),freePlanConfirmed:env.CLOUDFLARE_WORKERS_FREE_CONFIRMED==='true',tokenStatus:'unchecked',generationTested:false,budget:{day,localDailyLimit:8,attempts:0,blocked:false,remaining:8,resetsAt:reset.toISOString()},accountNeuronsRemaining:null,cache:{championship:false,upgradeStatus:'unknown',upgradeCount:0}};
  try {
    const saved=JSON.parse(await read(new URL('../data/live/ai/budget.json',import.meta.url),'utf8'));
    if(saved.day===day){if(!Number.isInteger(saved.attempts)||saved.attempts<0||typeof saved.blocked!=='boolean')throw Error('invalid_budget');report.budget.attempts=saved.attempts;report.budget.blocked=saved.blocked;report.budget.remaining=saved.blocked?0:Math.max(0,8-saved.attempts);}
  } catch(error) {if(error.code!=='ENOENT'){report.budget.blocked=true;report.budget.remaining=0;report.budget.error='budget_unreadable';}}
  try {
    const snapshot=JSON.parse(await read(new URL('../data/live/snapshot.json',import.meta.url),'utf8'));
    const cached=JSON.parse(await read(new URL(`../data/live/ai/${analysisKey(snapshot)}.json`,import.meta.url),'utf8'));
    report.cache.championship=cached.snapshotHash===snapshot.hash&&!!validateAnalysis(cached.output,snapshot.data.sourceId);
  } catch { /* A missing/invalid cache is not a connection failure. */ }
  try {
    const upgrades=JSON.parse(await read(new URL('../data/live/ai/upgrades/status.json',import.meta.url),'utf8'));
    report.cache.upgradeStatus=upgrades.state;
    report.cache.upgradeCount=Number.isInteger(upgrades.cached)?upgrades.cached:0;
  } catch { /* Optional cached content. */ }
  if(!report.configured){report.tokenStatus='not_configured';return report;}
  if(!/^[a-f0-9]{32}$/i.test(account)){report.tokenStatus='invalid_account';return report;}
  try {
    const response=await request('https://api.cloudflare.com/client/v4/user/tokens/verify',{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});
    const body=await response.json();
    report.tokenStatus=response.ok&&body.success===true&&body.result?.status==='active'?'active':'verification_failed';
  } catch {report.tokenStatus='unavailable';}
  return report;
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){
  const report=await checkWorkersAI();console.log(JSON.stringify(report,null,2));
  if(!report.configured||!report.freePlanConfirmed||report.tokenStatus!=='active')process.exitCode=1;
}
