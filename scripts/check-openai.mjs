// Local configuration check only: no provider calls, charges, or budget writes.
import {readFile} from 'node:fs/promises';
import {AI_MODEL,AI_DAILY_LIMIT,openAIConfigured} from '../src/lib/ai/config.mjs';
const day=new Date().toISOString().slice(0,10);
let budget={day,attempts:0,blocked:false};
try{const saved=JSON.parse(await readFile(new URL('../data/live/ai/budget.json',import.meta.url),'utf8'));if(!saved||!Number.isInteger(saved.attempts)||saved.attempts<0||typeof saved.blocked!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)||saved.day>day)throw Error('invalid_budget');if(saved.day===day)budget=saved;}
catch(e){if(e.code!=='ENOENT')budget={day,attempts:AI_DAILY_LIMIT,blocked:true};}
console.log(JSON.stringify({provider:'OpenAI',model:AI_MODEL,keyPresent:!!process.env.OPENAI_API_KEY?.trim(),billingConfirmed:process.env.OPENAI_BILLING_CONFIRMED==='true',configured:openAIConfigured(),webSearch:'native Responses API',generationTested:false,networkCalls:0,budget:{...budget,limit:AI_DAILY_LIMIT}},null,2));
if(!openAIConfigured())process.exitCode=1;
