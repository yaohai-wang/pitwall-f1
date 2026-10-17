// Read-only configuration and GET /models check; never generates text or writes budgets.
import {readFile} from 'node:fs/promises';
import {AI_MODEL,AI_DAILY_LIMIT,openAIConfigured} from '../src/lib/ai/config.mjs';
import {checkModel} from './openai-model-check.mjs';
const check=await checkModel({key:process.env.OPENAI_API_KEY,billingConfirmed:process.env.OPENAI_BILLING_CONFIRMED==='true',model:AI_MODEL});
const day=new Date().toISOString().slice(0,10);
let budget={day,attempts:0,blocked:false};
try{const saved=JSON.parse(await readFile(new URL('../data/live/ai/budget.json',import.meta.url),'utf8'));if(!saved||!Number.isInteger(saved.attempts)||saved.attempts<0||typeof saved.blocked!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)||saved.day>day)throw Error('invalid_budget');if(saved.day===day)budget=saved;}
catch(e){if(e.code!=='ENOENT')budget={day,attempts:AI_DAILY_LIMIT,blocked:true};}
console.log(JSON.stringify({provider:'OpenAI',model:AI_MODEL,keyPresent:!!process.env.OPENAI_API_KEY?.trim(),billingConfirmed:process.env.OPENAI_BILLING_CONFIRMED==='true',configured:openAIConfigured(),webSearch:'native Responses API',generationTested:false,...check,budget:{...budget,limit:AI_DAILY_LIMIT}},null,2));
if(check.status!=='model_available')process.exitCode=1;
