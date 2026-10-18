// Server/CLI only. No browser imports: credentials never enter a payload or log.
import {mkdir,open,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {AI_MODEL,AI_DAILY_LIMIT,openAIConfigured} from './config.mjs';
const save=async(file,value)=>{await writeFile(file+'.tmp',JSON.stringify(value));await rename(file+'.tmp',file);};
export function structuredPayload(payload,name){
 return {input:payload.messages.map(m=>({...m,content:m.content.replace(/\n\/no_think$/,'')})),text:{format:{type:'json_schema',name,strict:true,schema:payload.response_format.json_schema}},max_output_tokens:payload.max_tokens};
}
export function responseText(body){
 if(body?.status!=='completed'||!Array.isArray(body.output))throw Error('invalid_model_output');
 const messages=body.output.filter(o=>o.type==='message');
 if(messages.some(m=>m.content?.some(c=>c.type==='refusal')))throw Error('invalid_model_output');
 const text=messages.flatMap(m=>m.content??[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n');
 if(!text?.trim())throw Error('invalid_model_output');return text;
}
export async function requestOpenAI(payload,signal=AbortSignal.timeout(55000)){
 if(process.env.PAID_AI_DISABLED==='1')throw Error('paid_ai_disabled');
 if(process.env.ASSISTANT_CLOUD_ONLY==='true')throw Error('not_configured');
 if(!openAIConfigured())throw Error('not_configured');
 if(process.env.DATA_MODE==='demo')throw Error('not_configured');
 if(JSON.stringify(payload).length>60000)throw Error('input_limit');
 const dir=path.join(process.cwd(),'data/live/ai');await mkdir(dir,{recursive:true});let lock;
 try{lock=await open(path.join(dir,'generation.lock'),'wx');}catch{throw Error('rate_limited');}
 try{
  const file=path.join(dir,'budget.json'),day=new Date().toISOString().slice(0,10);let saved;
  try{saved=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw Error('unavailable');}
  if(saved!==undefined&&(!saved||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)||!Number.isFinite(Date.parse(saved.day))||saved.day>day||!Number.isInteger(saved.attempts)||saved.attempts<0||typeof saved.blocked!=='boolean'))throw Error('unavailable');
  const budget=saved?.day===day?saved:{day,attempts:0,blocked:false};
  if(budget.blocked||budget.attempts>=AI_DAILY_LIMIT)throw Error('daily_limit');
  signal.throwIfAborted();budget.attempts++;await save(file,budget);
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({...payload,model:AI_MODEL,store:false,reasoning:{effort:'none'},max_output_tokens:Math.min(payload.max_output_tokens??1600,3200),max_tool_calls:2}),redirect:'error',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(55000)])});
  if(!response.ok){if([401,403,429].includes(response.status)){budget.blocked=true;await save(file,budget);}throw Error(response.status===429?'daily_limit':'unavailable');}
  const reader=response.body?.getReader();if(!reader)throw Error('unavailable');let length=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>512*1024)throw Error('response_limit');chunks.push(value);}}finally{await reader.cancel();}
  const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));responseText(body);return body;
 }finally{await lock.close();await unlink(path.join(dir,'generation.lock'));}
}
