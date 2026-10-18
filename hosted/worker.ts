import handler from 'vinext/server/fetch-handler';
import {publicData} from './lib/public-data';
import {enqueue,runPipelineTask,type PipelineTask} from './lib/pipeline';

export default {
  fetch(request:Request,env:Cloudflare.Env,ctx:ExecutionContext){const path=new URL(request.url).pathname;return path.startsWith('/api/public/')||path==='/api/data-version'?publicData(request):handler.fetch(request,env,ctx);},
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
