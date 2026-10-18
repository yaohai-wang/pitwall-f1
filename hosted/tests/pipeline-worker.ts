// Local-only test entry. Never imported by the production Worker.
import {runPipelineTask} from '../lib/pipeline';
import {loadCurrent} from '../lib/storage';
import {publicData} from '../lib/public-data';
import type {PipelineTask} from '../lib/pipeline';
export default {
 async fetch(request:Request,env:{PIPELINE:Queue}){if(new URL(request.url).pathname==='/__ready')return new Response('ready');if(new URL(request.url).pathname==='/current')return Response.json(await loadCurrent());if(new URL(request.url).pathname.startsWith('/api/public/'))return publicData(request);const task=await request.json() as PipelineTask;let next:unknown=null;const queue={send:async(value:unknown)=>{next=value;await env.PIPELINE.send(value);}} as unknown as Queue;try{await runPipelineTask(task,queue);return Response.json({next});}catch(error){return Response.json({error:String(error)},{status:500});}},
 async queue(batch:MessageBatch){for(const message of batch.messages)message.ack();}
};
