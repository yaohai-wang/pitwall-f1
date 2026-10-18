import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';
import path from 'node:path';
const require=createRequire(import.meta.url),sql=new DatabaseSync(':memory:');
sql.exec('CREATE TABLE ai_budget(day TEXT PRIMARY KEY,attempts INTEGER,blocked INTEGER);'+readFileSync('hosted/drizzle/0003_assistant_rate.sql','utf8')+readFileSync('hosted/drizzle/0004_shared_budget.sql','utf8'));
function prepare(query){let values=[];const statement=sql.prepare(query);const object={bind(...v){values=v;return object;},async run(){return {meta:{changes:statement.run(...values).changes}};},async first(){return statement.get(...values)??null;},async all(){return {results:statement.all(...values),meta:{changes:1}};}};return object;}
const db={prepare,async batch(statements){return Promise.all(statements.map(s=>s.all()));}};
// batch result metadata must reflect INSERT OR IGNORE changes as D1 does.
db.batch=async statements=>{const out=[];for(const s of statements){const r=await s.all();r.meta.changes=sql.prepare('SELECT changes() n').get().n;out.push(r);}return out;};
const day=new Date().toISOString().slice(0,10),seed={'ai/budget.json':{day,attempts:8,blocked:false}};
const env={OPENAI_API_KEY:'fixture-key',OPENAI_BILLING_CONFIRMED:'true',ASSISTANT_ENABLED:'true',DATA_MODE:'real',ASSISTANT_ORIGIN:'https://f1.youkai-ou.com',ASSISTANT_SIGNING_SECRET:'test-only-signing-secret-long-enough-for-fixtures'};
const modules=new Map();let calls=0,mode='success';
async function transport(url,options){assert.equal(url,'https://api.openai.com/v1/responses');calls++;const body=JSON.parse(options.body);assert.equal(body.model,'gpt-6-luna');assert.equal(body.max_tool_calls,2);assert(body.max_output_tokens<=3200);assert.equal(body.store,false);if(mode==='limit')return new Response('',{status:429});return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Fixture only'}]}]});}
function load(file){file=path.resolve(file);if(modules.has(file))return modules.get(file).exports;const loaded={exports:{}};modules.set(file,loaded);const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const localRequire=name=>name==='server-only'?{}:name==='@/lib/storage'?{database:()=>db,seed}:name.startsWith('.')?load(path.resolve(path.dirname(file),name)+'.ts'):require(name);runInNewContext(code,{module:loaded,exports:loaded.exports,require:localRequire,process:{env},Buffer,Date,AbortSignal,Request,URL,fetch:transport});return loaded.exports;}
const {requestOpenAI,budgetUnavailable}=load('hosted/lib/assistant/transport.ts'),{allowRequest}=load('hosted/lib/assistant/rate.ts');const request=()=>requestOpenAI({input:'fixture',max_output_tokens:9000},new AbortController().signal);let checks=0;
assert.equal(await budgetUnavailable(),'not_configured');await assert.rejects(request,/not_configured/);assert.equal(calls,0);checks++;sql.prepare('INSERT INTO assistant_budget_authority VALUES(?,?,?,?,?)').run('shared-v1',new Date().toISOString(),day,8,0);assert.equal(await budgetUnavailable(),'daily_limit');await assert.rejects(request,/daily_limit/);assert.equal(calls,0);assert.equal(sql.prepare('SELECT attempts FROM ai_budget').get().attempts,8);checks++;
// Isolated in-memory fixture only: production files/counters never modified.
sql.exec('DELETE FROM ai_budget');sql.exec("UPDATE assistant_budget_authority SET import_day='2020-01-01'");
const results=await Promise.allSettled(Array.from({length:12},request));assert.equal(results.filter(r=>r.status==='fulfilled').length,8);assert.equal(calls,8);assert.equal(sql.prepare('SELECT attempts FROM ai_budget').get().attempts,8);checks++;
sql.exec('DELETE FROM ai_budget');mode='limit';await assert.rejects(request,/daily_limit/);const before=calls;await assert.rejects(request,/daily_limit/);assert.equal(calls,before);assert.equal(sql.prepare('SELECT blocked FROM ai_budget').get().blocked,1);checks++;
env.PAID_AI_DISABLED='1';await assert.rejects(request,/paid_ai_disabled/);assert.equal(calls,before);checks++;
assert(await allowRequest('session','address','one'));assert(!await allowRequest('session','address','one'));for(let i=0;i<4;i++)assert(await allowRequest('session','address',String(i)));assert(!await allowRequest('other-session','address','blocked'));checks++;
const {sameOrigin,session,signContext,verifyContext}=load('hosted/lib/assistant/security.ts');
const valid=new Request('https://f1.youkai-ou.com/api/assistant/chat',{headers:{host:'f1.youkai-ou.com',origin:'https://f1.youkai-ou.com',cookie:'other=x; pitwall-assistant=session-123; another=y'}});
assert(sameOrigin(valid));assert.equal(session(valid),'session-123');assert(!sameOrigin(new Request(valid,{headers:{host:'f1.youkai-ou.com',origin:'https://invalid.example'}})));assert.equal(session(new Request(valid,{headers:{cookie:'not-pitwall-assistant=wrong'}})),'');
const ticket=signContext({pageId:'/en/standings',version:'revision',snapshotId:'snapshot'},session(valid),'page_only');assert.equal(verifyContext(ticket,'session-123').version,'revision');assert.throws(()=>verifyContext(ticket,'wrong-session'));assert.throws(()=>verifyContext(ticket+'x','session-123'));checks++;
const report={checks,transport:'mocked',realProviderCalls:0,productionBudgetWrites:0,quota:'atomic 8/day; imported usage retained; blocked day retained',rate:'D1 session/address and duplicate request protection'};writeFileSync('docs/validation/hosted-assistant-2026-10-18.json',JSON.stringify(report,null,2)+'\n');console.log(report);sql.close();
