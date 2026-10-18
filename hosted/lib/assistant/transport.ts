import 'server-only';
import {database} from '@/lib/storage';
import {AI_MODEL,openAIConfigured} from './config';

export function structuredPayload(payload:{messages:{role:string;content:string}[];response_format:{json_schema:unknown};max_tokens:number},name:string){
 return {input:payload.messages.map(m=>({...m,content:m.content.replace(/\n\/no_think$/,'')})),text:{format:{type:'json_schema',name,strict:true,schema:payload.response_format.json_schema}},max_output_tokens:payload.max_tokens};
}
export function responseText(body:{status?:string;output?:{type:string;content?:{type:string;text?:string}[]}[]}){
 if(body?.status!=='completed'||!Array.isArray(body.output))throw Error('invalid_model_output');
 const parts=body.output.filter(o=>o.type==='message').flatMap(m=>m.content??[]);
 if(parts.some(p=>p.type==='refusal'))throw Error('invalid_model_output');
 const text=parts.filter(p=>p.type==='output_text').map(p=>p.text??'').join('\n');
 if(!text.trim())throw Error('invalid_model_output');return text;
}
// Reserve before the sole outbound call. Failed calls retain their reservation.
// Explicit authority activation is required: public seed intentionally contains
// no private budget. Missing activation must never grant a fresh allowance.
export async function budgetUnavailable(){
 const day=new Date().toISOString().slice(0,10);
 const row=await database().prepare("SELECT a.import_day,a.import_attempts,a.import_blocked,b.attempts,b.blocked FROM assistant_budget_authority a LEFT JOIN ai_budget b ON b.day=? WHERE a.id='shared-v1'").bind(day).first<{import_day:string;import_attempts:number;import_blocked:number;attempts:number|null;blocked:number|null}>();
 if(!row)return 'not_configured';
 return row.blocked||row.import_day===day&&row.import_blocked||Math.max(row.attempts??0,row.import_day===day?row.import_attempts:0)>=8?'daily_limit':null;
}
export async function reserveBudget(){
 const db=database(),day=new Date().toISOString().slice(0,10);
 const authority=await db.prepare("SELECT import_day,import_attempts,import_blocked FROM assistant_budget_authority WHERE id='shared-v1'").first<{import_day:string;import_attempts:number;import_blocked:number}>();
 if(!authority)throw Error('not_configured');
 const sameDay=authority.import_day===day;
 await db.prepare('INSERT INTO ai_budget(day,attempts,blocked) VALUES(?,?,?) ON CONFLICT(day) DO UPDATE SET attempts=MAX(ai_budget.attempts,excluded.attempts),blocked=MAX(ai_budget.blocked,excluded.blocked)').bind(day,sameDay?authority.import_attempts:0,sameDay?authority.import_blocked:0).run();
 const reserved=await db.prepare('UPDATE ai_budget SET attempts=attempts+1 WHERE day=? AND blocked=0 AND attempts<8 RETURNING attempts').bind(day).first();
 if(!reserved)throw Error('daily_limit');return day;
}
export async function requestOpenAI(payload:Record<string,unknown>,signal:AbortSignal){
 if(process.env.PAID_AI_DISABLED==='1')throw Error('paid_ai_disabled');
 if(!openAIConfigured()||process.env.ASSISTANT_ENABLED!=='true'||process.env.DATA_MODE==='demo')throw Error('not_configured');
 if(JSON.stringify(payload).length>60000)throw Error('input_limit');signal.throwIfAborted();
 const day=await reserveBudget();
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({...payload,model:AI_MODEL,store:false,reasoning:{effort:'none'},max_output_tokens:Math.min(Number(payload.max_output_tokens??1600),3200),max_tool_calls:2}),redirect:'error',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(55000)])});
 if(!response.ok){if([401,403,429].includes(response.status))await database().prepare('UPDATE ai_budget SET blocked=1 WHERE day=?').bind(day).run();throw Error(response.status===429?'daily_limit':'unavailable');}
 const reader=response.body?.getReader();if(!reader)throw Error('unavailable');let length=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>512*1024)throw Error('response_limit');chunks.push(value);}}finally{await reader.cancel();}
 const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));responseText(body);return body;
}
