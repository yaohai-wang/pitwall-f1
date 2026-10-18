import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

// Exercise the actual route, signing, retrieval and model modules. Only the
// snapshot repository and external HTTP transports are replaced with fixtures.
const require=createRequire(import.meta.url),modules=new Map();
const {NextRequest}=require('next/server');
const temp=await mkdtemp(path.join(tmpdir(),'pitwall-web-api-'));
let moduleRoot=temp;
const raw=JSON.parse(readFileSync('data/live/snapshot.json','utf8'));
const env={DATA_MODE:'real',ASSISTANT_ENABLED:'true',ASSISTANT_SITE_ENABLED:'true',ASSISTANT_WEB_ENABLED:'true',ASSISTANT_ORIGIN:'http://127.0.0.1:3000',OPENAI_API_KEY:'test-openai-key',OPENAI_BILLING_CONFIRMED:'true'};
let modelCalls=0,mode='success',lastPayload;
const fixtureText='Fixture: 2021 rules. [source]';
function fixture(){return {status:'completed',output:[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text:fixtureText,annotations:[{type:'url_citation',url:'https://www.fia.com/news/test-fixture',title:'Fixture source',start_index:21,end_index:29}]}]}]};}
async function transport(url,options){
 assert.equal(url,'https://api.openai.com/v1/responses');modelCalls++;lastPayload=JSON.parse(options.body);
 assert.equal(lastPayload.model,'gpt-6-luna');assert.equal(lastPayload.store,false);assert.equal(lastPayload.max_tool_calls,2);
 assert(!options.body.includes(env.OPENAI_API_KEY));assert.equal(options.redirect,'error');
 if(mode==='failed')return new Response('',{status:500});
 if(mode==='quota')return new Response('',{status:429});
 if(mode==='revoke')env.ASSISTANT_WEB_ENABLED='false';
 const body=fixture();
 if(mode==='uncited')body.output[1].content[0].annotations=[];
 if(mode==='incomplete')body.status='incomplete';
 if(mode==='private')body.output[1].content[0].annotations[0].url='https://127.0.0.1/secret';
 if(mode==='no_search')body.output.shift();
 return Response.json(body);
}
function load(file){
 file=path.resolve(file);if(modules.has(file))return modules.get(file).exports;
 const loaded={exports:{}};modules.set(file,loaded);
 const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const localRequire=name=>{
  if(name==='server-only')return {};
  if(name==='@/lib/live/repository')return {getLiveSnapshot:async()=>({snapshot:raw,stale:true})};
  if(name.startsWith('@/'))return load('src/'+name.slice(2)+'.ts');
  if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name)+(path.extname(name)?'':'.ts'));
  return require(name);
 };
 runInNewContext(code,{module:loaded,exports:loaded.exports,require:localRequire,process:{env,cwd:()=>moduleRoot},Buffer,URL,Intl,Date,AbortSignal,console:{info(){}},fetch:transport});return loaded.exports;
}
const headers={host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000','content-type':'application/json'};
let checks=0;
const budget=path.join(temp,'data/live/ai/budget.json');
const reset=()=>writeFile(budget,JSON.stringify({day:new Date().toISOString().slice(0,10),attempts:0,blocked:false}));
try{
 await mkdir(path.join(temp,'data/live/ai'),{recursive:true});
 const {resolveAssistantPage}=load('src/lib/assistant/context.ts');
 const {GET}=load('src/app/api/assistant/context/route.ts');
 const {POST}=load('src/app/api/assistant/chat/route.ts');
 const {parseWebResponse}=load('src/lib/assistant/openai-web.ts');
 const makeTicket=async(scope='web',pageId='/zh/teams/mercedes')=>{
  const page=await resolveAssistantPage(pageId,raw);
  const result=await GET(new NextRequest('http://127.0.0.1:3000/api/assistant/context?'+new URLSearchParams({pageId,version:page.version,scope}),{headers}));
  assert.equal(result.status,200);return {info:await result.json(),cookie:'pitwall-assistant='+result.cookies.get('pitwall-assistant').value};
 };
 const ask=async(ticket,message='2021 年的最新相关规则是什么？',extra={})=>{
  const r=await POST(new NextRequest('http://127.0.0.1:3000/api/assistant/chat',{method:'POST',headers:{...headers,cookie:ticket.cookie},body:JSON.stringify({message,contextId:ticket.info.contextId,requestId:crypto.randomUUID(),...extra})}));
  return {http:r.status,body:await r.json()};
 };
 // Missing key or billing confirmation never sends a request or consumes quota.
 for(const key of ['OPENAI_API_KEY','OPENAI_BILLING_CONFIRMED']){
  const saved=env[key];env[key]='';const t=await makeTicket();assert.equal(t.info.configured,false);assert.equal(t.info.webConfigured,false);
  assert.equal((await ask(t)).body.status,'not_configured');assert.equal(modelCalls,0);env[key]=saved;checks++;
 }
 await reset();const answer=(await ask(await makeTicket())).body;
 assert.equal(answer.status,'supported');assert.equal(answer.search.provider,'OpenAI');assert.equal(answer.sources.length,1);assert.equal(answer.sources[0].publishedAt,undefined);
 assert.equal(answer.sources[0].text,'');assert.equal(answer.citations.length,1);assert.equal(answer.answer.slice(answer.citations[0].start,answer.citations[0].end),'[source]');
 assert.equal(lastPayload.tools[0].type,'web_search');assert.equal(lastPayload.tool_choice,'required');assert(!lastPayload.tools[0].filters);assert.equal(modelCalls,1);checks++;
 const calls=modelCalls;
 assert.equal((await ask(await makeTicket('page_only'))).body.status,'data_stale');
 assert.equal((await ask(await makeTicket('page_only'),'2021 年的规则')).body.status,'insufficient_evidence');assert.equal(modelCalls,calls);checks++;
 assert.equal((await ask(await makeTicket(),'q',{model:'other'})).http,400);checks++;
 const bad=await makeTicket();bad.cookie='pitwall-assistant=wrong';assert.equal((await ask(bad)).http,400);checks++;
 const upgrade=await makeTicket('web','/en/teams/mercedes/upgrades?race=2');assert(upgrade.info.webOnly);assert.deepEqual(Array.from(upgrade.info.scopes),['web']);checks++;
 for(const [testMode,expected] of [['uncited','insufficient_evidence'],['failed','web_unavailable'],['incomplete','web_unavailable'],['private','web_unavailable'],['no_search','web_unavailable']]){
  await reset();mode=testMode;const r=await ask(await makeTicket());assert.equal(r.body.status,expected);assert.equal(r.body.sources.length,0);checks++;
 }
 const malformed=fixture();malformed.output[1].content[0].annotations[0].end_index=9999;assert.throws(()=>parseWebResponse(malformed,new Date().toISOString()));checks++;
 await reset();mode='revoke';assert.equal((await ask(await makeTicket())).http,409);env.ASSISTANT_WEB_ENABLED='true';checks++;
 await reset();mode='quota';assert.equal((await ask(await makeTicket())).body.status,'daily_limit');const quotaCalls=modelCalls;
 assert.equal((await ask(await makeTicket())).body.status,'daily_limit');assert.equal(modelCalls,quotaCalls);checks++;
 await writeFile(budget,JSON.stringify({day:'2020-01-01',attempts:-1,blocked:false}));mode='success';assert.equal((await ask(await makeTicket())).body.status,'web_unavailable');assert.equal(modelCalls,quotaCalls);checks++;
 const {getUpgradeAnalysis}=load('src/lib/live/upgrade-ai.ts');
 moduleRoot=process.cwd();
 const upgrades=JSON.parse(readFileSync('data/live/upgrades.json','utf8'));const retained=await getUpgradeAnalysis(upgrades);assert.equal(Object.keys(retained.records).length,upgrades.entries.filter(e=>e.reviewedAt).length);assert(Object.values(retained.records).every(r=>['@cf/qwen/qwen3-30b-a3b-fp8','gpt-6-luna','codex-reviewed'].includes(r.model)));checks++;
 const {getAIAnalysis}=load('src/lib/live/ai.ts');const historical=await getAIAnalysis(raw);assert.equal(historical.analysis,null);assert.equal(historical.state,'pending');checks++;
 moduleRoot=temp;
 console.log(`OpenAI Luna: ${checks} API-flow checks passed; HTTP transport mocked, no real charges or production budget writes.`);
 await writeFile('docs/assistant-openai-api-check-2026-10-18.json',JSON.stringify({checkedAt:new Date().toISOString(),checks,model:'gpt-6-luna',provider:'OpenAI',realProviderCalls:0,transport:'mocked',checksPassed:true},null,2)+'\n');
}finally{await rm(temp,{recursive:true,force:true});}
