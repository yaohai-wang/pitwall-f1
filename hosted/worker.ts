import {NextRequest} from 'next/server';
import {GET as assistantPage} from './app/api/assistant/page/route';
import {GET as assistantContext} from './app/api/assistant/context/route';
import {POST as assistantChat} from './app/api/assistant/chat/route';
import {publicData} from './lib/public-data';
import {enqueue,runPipelineTask,type PipelineTask} from './lib/pipeline';
import {GET as maintenanceGet,POST as maintenancePost} from './app/api/maintenance/route';

export default {
  fetch(request:Request){
    const path=new URL(request.url).pathname;
    if(path==='/api/maintenance')return request.method==='GET'?maintenanceGet(request):request.method==='POST'?maintenancePost(request):new Response(null,{status:405});
    if(path.startsWith('/api/public/')||path==='/api/data-version')return publicData(request);
    if(path==='/api/assistant/page'&&request.method==='GET')return assistantPage(new NextRequest(request));
    if(path==='/api/assistant/context'&&request.method==='GET')return assistantContext(new NextRequest(request));
    if(path==='/api/assistant/chat'&&request.method==='POST')return assistantChat(new NextRequest(request));
    return new Response(null,{status:404});
  },
  async scheduled(event:ScheduledController,env:Cloudflare.Env,ctx:ExecutionContext){
    if(!env.PIPELINE)throw Error('pipeline_not_configured');
    const date=new Date(event.scheduledTime),started=date.toISOString(),minute=date.getUTCMinutes();
    const stage=minute===7?'start':date.getUTCHours()===23&&minute===17?'news-index':date.getUTCHours()===23&&minute===27?'fia-index':null;
    if(stage)ctx.waitUntil(enqueue({run:started.slice(0,16)+':'+stage,stage,started,daily:false},env.PIPELINE));
  },
  async queue(batch:MessageBatch<PipelineTask>,env:Cloudflare.Env){
    if(!env.PIPELINE||batch.messages.length!==1)throw Error('one_stage_per_invocation_required');
    const message=batch.messages[0];
    try{await runPipelineTask(message.body,env.PIPELINE);message.ack();}
    catch(error){console.error(JSON.stringify({job:'free-pipeline',stage:message.body.stage,state:'failed',reason:error instanceof Error?error.message:'failed'}));message.retry({delaySeconds:60});}
  },
};
