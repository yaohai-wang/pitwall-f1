// Prepare SQL only. Apply to production D1 with Wrangler after local paid calls
// are disabled. This never clears usage, unblocks a day, or raises the limit.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
if(process.env.ASSISTANT_CLOUD_ONLY!=='true')throw Error('Disable local paid calls with ASSISTANT_CLOUD_ONLY=true before transferring budget authority');
const budget=JSON.parse(await readFile('data/live/ai/budget.json','utf8'));
const today=new Date().toISOString().slice(0,10);
if(!/^\d{4}-\d{2}-\d{2}$/.test(budget.day)||budget.day>today||!Number.isInteger(budget.attempts)||budget.attempts<0||typeof budget.blocked!=='boolean')throw Error('Invalid budget; cannot activate online assistant');
const sql=`INSERT INTO ai_budget(day,attempts,blocked) VALUES('${budget.day}',${budget.attempts},${Number(budget.blocked)}) ON CONFLICT(day) DO UPDATE SET attempts=MAX(ai_budget.attempts,excluded.attempts),blocked=MAX(ai_budget.blocked,excluded.blocked);\nINSERT OR IGNORE INTO assistant_budget_authority(id,activated_at,import_day,import_attempts,import_blocked) VALUES('shared-v1','${new Date().toISOString()}','${budget.day}',${budget.attempts},${Number(budget.blocked)});\n`;
await mkdir('tmp/deploy',{recursive:true});await writeFile('tmp/deploy/import-budget.sql',sql,{mode:0o600});console.log(JSON.stringify({prepared:'tmp/deploy/import-budget.sql',day:budget.day,attempts:budget.attempts,blocked:budget.blocked,applied:false}));
