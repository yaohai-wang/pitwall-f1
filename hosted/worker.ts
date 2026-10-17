import handler from 'vinext/server/fetch-handler';
import {runCollector} from './lib/scheduled';

export default {
  fetch:handler.fetch,
  async scheduled(event:ScheduledController,_env:Cloudflare.Env,ctx:ExecutionContext){
    const jobs={'7 * * * *':'races','17 0 * * *':'upgrades','*/15 * * * *':'news'} as const;
    const job=jobs[event.cron as keyof typeof jobs];
    if(!job)throw Error('Unknown schedule');
    ctx.waitUntil(runCollector(job));
  },
};
