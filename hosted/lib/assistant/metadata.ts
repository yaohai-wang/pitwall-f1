import {database} from '@/lib/storage';
import {teamName} from '@/lib/live/locale';
import {teamSlug} from '@/lib/live/types';
import type {PageContext} from './types';
// A context ticket binds the immutable publication revision and canonical page
// separately. Any publication change invalidates it, including news-only edits.
export async function assistantMetadata(pageId:string):Promise<PageContext|null>{
 if(pageId.length>500||!/^\/(zh|en)\//.test(pageId)||pageId.includes('#'))return null;
 const u=new URL(pageId,'https://f1.youkai-ou.com'),parts=u.pathname.split('/').filter(Boolean),locale=parts[0] as 'zh'|'en',zh=locale==='zh';
 if([...u.searchParams.keys()].some(k=>!['type','round','race','part','season','q','team','category','view','session','limit','rule'].includes(k)))return null;
 const labels:Record<string,[string,string]>={home:['围场首页','Home'],teams:['车队','Teams'],overview:['车队概览','Team overview'],drivers:['车手资料','Driver profiles'],standings:['赛季积分榜','Season standings'],results:['比赛赛果','Race results'],news:['围场新闻','Paddock news'],upgrades:['赛车升级','Car upgrades'],championship:['冠军预测','Championship forecast'],calendar:['赛季赛历','Race calendar'],rules:['赛事规则','Rules'],methodology:['方法与数据','Methodology']};
 const team=parts[1]==='teams'&&parts[2]?parts[2]:null,pageModule=team?(parts[3]??'overview'):parts[1];
 if(!labels[pageModule]||parts.length>(team?4:pageModule==='drivers'?3:2)||pageModule==='upgrades'&&!team||pageModule==='drivers'&&!team&&!parts[2])return null;
 if(team&&!['overview','drivers','news','results','upgrades'].includes(pageModule))return null;
 const row=await database().prepare("SELECT m.* FROM live_pointer l JOIN assistant_page_metadata m ON m.version=l.version WHERE l.id='live'").first<{version:string;hash:string;asOf:string;fetchedAt:string;teams:string;drivers:string}>();
 if(!row||team&&!(JSON.parse(row.teams) as string[]).some(t=>teamSlug(t)===team)||pageModule==='drivers'&&!team&&!(JSON.parse(row.drivers) as string[]).includes(parts[2]))return null;
 const local=['overview','drivers','standings','results','news'].includes(pageModule),canonical=u.pathname+(u.searchParams.size?'?'+u.searchParams.toString():'');
 return {pageId:canonical,title:(team?teamName(team,locale)+' · ':'')+labels[pageModule][zh?0:1],locale,version:row.version,snapshotId:row.hash,dataAsOf:row.asOf,fetchedAt:row.fetchedAt,sources:[],...(!local?{webOnly:true}:{})};
}
