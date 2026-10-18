import 'server-only';
import {openAIConfigured} from './config';
import {createHash} from 'node:crypto';
import type {LiveSnapshot} from '../live/types';
import {driverName,teamSlug} from '../live/types';
import {localizedSnapshot,teamName} from '../live/locale';
import {getPaddockNews} from '../live/news';
import type {Evidence,PageContext} from './types';
import {webEnabled} from './web';
export const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const enabled=()=>process.env.ASSISTANT_ENABLED==='true'&&process.env.DATA_MODE!=='demo';
export const configured=openAIConfigured;
export const safeSource=(url:string)=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&['api.jolpi.ca','www.formula1.com','www.fia.com'].includes(u.hostname);}catch{return false;}};

// Registered public modules only. No arbitrary paths, HTML fetching or user-provided evidence.
export async function resolvePage(pageId:string,raw:LiveSnapshot):Promise<PageContext|null>{
 if(pageId.length>500||!/^\/(zh|en)\//.test(pageId)||pageId.includes('#'))return null;
 const u=new URL(pageId,'http://localhost'),parts=u.pathname.split('/').filter(Boolean),locale=parts[0] as 'zh'|'en';
 if([...u.searchParams.keys()].some(k=>!['type','round','q','team','category','view','session','limit'].includes(k)))return null;
 const snapshot=localizedSnapshot(raw,locale),{data}=snapshot,zh=locale==='zh';
 const teamId=parts[1]==='teams'?parts[2]:undefined;
 if(teamId&&!data.constructors.some(c=>teamSlug(c.Constructor.constructorId)===teamId))return null;
 const pageModule=teamId?(parts[3]??'overview'):parts[1];
 if(parts.length>(teamId?4:parts[1]==='drivers'?3:2))return null;
 const url=`https://api.jolpi.ca/ergast/f1/${data.season}/driverStandings/`;
 const sources:Evidence[]=[];
 const add=(id:string,title:string,value:unknown,sourceUrl=url,asOf=data.asOf)=>{const text=typeof value==='string'?value:JSON.stringify(value);sources.push({id,title,text,url:sourceUrl,dataAsOf:asOf,version:digest(value)});};
 let dataAsOf=data.asOf,fetchedAt=data.fetchedAt;
 let title=teamId?teamName(teamId,locale)+' · ':'';
 if(pageModule==='overview'&&teamId){
  const team=data.constructors.find(c=>teamSlug(c.Constructor.constructorId)===teamId)!;
  const forecast=snapshot.prediction.constructors.find(c=>teamSlug(c.id)===teamId);
  title+=zh?'车队概览':'Team overview';
  add('team-'+teamId,team.Constructor.name,{season:data.season,position:team.position,points:team.points,wins:team.wins,experimentalForecast:forecast?Number(forecast.probability.toFixed(1)):null,forecastUnit:'percent',forecastIsLocal:true},url.replace('driverStandings','constructorStandings'));
 }else if(pageModule==='drivers'){
  let rows=data.drivers;
  if(teamId){const ids=new Set(data.races.at(-1)?.Results?.filter(r=>teamSlug(r.Constructor.constructorId)===teamId).map(r=>r.Driver.driverId));rows=rows.filter(d=>ids.has(d.Driver.driverId));}
  else if(parts[1]==='drivers'&&parts[2])rows=rows.filter(d=>d.Driver.driverId===parts[2]);else return null;
  if(!rows.length)return null;
  title+=zh?'车手资料':'Driver profiles';
  for(const d of rows){add('driver-'+d.Driver.driverId,driverName(d.Driver),{season:data.season,name:driverName(d.Driver),position:d.position,points:d.points,wins:d.wins,podiums:data.races.reduce((n,r)=>n+Number(r.Results?.some(x=>x.Driver.driverId===d.Driver.driverId&&Number(x.position)<=3)),0)});}
  if(rows.length===2)add('comparison',zh?'积分比较（本地计算）':'Points comparison (local calculation)',{first:driverName(rows[0].Driver),second:driverName(rows[1].Driver),firstPoints:Number(rows[0].points),secondPoints:Number(rows[1].points),difference:Number(rows[0].points)-Number(rows[1].points),formula:`${rows[0].points} - ${rows[1].points} = ${Number(rows[0].points)-Number(rows[1].points)}`});
  if(parts[1]==='drivers'&&parts[2])for(const r of data.races){const result=r.Results?.find(x=>x.Driver.driverId===parts[2]);if(result)add('race-'+r.round,r.raceName,{round:r.round,date:r.date,position:result.positionText,points:result.points,team:result.Constructor.name},`https://api.jolpi.ca/ergast/f1/${data.season}/${r.round}/results/`,r.date);}
 }else if(pageModule==='standings'&&!teamId){
  const constructors=u.searchParams.get('type')==='constructors';title=zh?'赛季积分榜':'Season standings';
  if(constructors)for(const d of data.constructors)add('team-'+d.Constructor.constructorId,d.Constructor.name,{season:data.season,position:d.position,points:d.points,wins:d.wins},url.replace('driverStandings','constructorStandings'));
  else for(const d of data.drivers)add('driver-'+d.Driver.driverId,driverName(d.Driver),{season:data.season,name:driverName(d.Driver),position:d.position,points:d.points,wins:d.wins});
 }else if(pageModule==='results'){
  title+=zh?'比赛赛果':'Race results';
  for(const r of [...data.races].reverse().filter(r=>(!u.searchParams.get('round')||r.round===u.searchParams.get('round'))&&(!u.searchParams.get('q')||r.raceName.toLowerCase().includes(u.searchParams.get('q')!.toLowerCase())))){
   const rows=(r.Results??[]).filter(x=>!teamId||teamSlug(x.Constructor.constructorId)===teamId);
   add('race-'+r.round,r.raceName,{season:data.season,round:r.round,date:r.date,results:rows.map(x=>({name:driverName(x.Driver),position:x.positionText,points:x.points,status:x.status}))},`https://api.jolpi.ca/ergast/f1/${data.season}/${r.round}/results/`,r.date);
  }
 }else if(pageModule==='news'){
  title+=zh?'围场新闻':'Paddock news';const news=await getPaddockNews();fetchedAt=news.checkedAt??data.fetchedAt;
  for(const a of news.articles.filter(a=>!(teamId||u.searchParams.get('team'))||a.teamIds.includes(teamId??u.searchParams.get('team')!)).filter(a=>!u.searchParams.get('category')||a.category===u.searchParams.get('category')).filter(a=>!u.searchParams.get('q')||(a.title[locale]+a.summary[locale]).toLowerCase().includes(u.searchParams.get('q')!.toLowerCase())))if(safeSource(a.source.url))add('news-'+a.id,a.title[locale],a.summary[locale],a.source.url,a.source.publishedAt);
 }else return null;
 if(pageModule==='news'&&sources.length)dataAsOf=sources.map(s=>s.dataAsOf).sort().at(-1)!;
 const canonical=u.pathname+(u.searchParams.size?'?'+u.searchParams.toString():'');
 return {pageId:canonical,title,locale,version:digest({sources,hash:raw.hash,pageId:canonical}),snapshotId:raw.hash,dataAsOf,fetchedAt,sources};
}

export async function siteEvidence(raw:LiveSnapshot,locale:'zh'|'en'){
 const pages=[`/${locale}/standings?type=drivers`,`/${locale}/standings?type=constructors`,`/${locale}/news`];
 const contexts=await Promise.all(pages.map(page=>resolvePage(page,raw)));
 return contexts.flatMap(c=>c?.sources??[]);
}

// A web-only context carries navigation context, never invented page evidence.
export async function resolveAssistantPage(pageId:string,raw:LiveSnapshot):Promise<PageContext|null>{
 const path=pageId.split('?')[0].split('/').filter(Boolean),module=path[1]==='teams'?(path[3]??'overview'):path[1];
 const local=['overview','drivers','standings','results','news'].includes(module)?await resolvePage(pageId,raw):null;if(local)return local;
 if(!webEnabled()||pageId.length>500||!/^\/(zh|en)\//.test(pageId)||pageId.includes('#'))return null;
 const u=new URL(pageId,'http://localhost'),parts=u.pathname.split('/').filter(Boolean),locale=parts[0] as 'zh'|'en';
 if([...u.searchParams.keys()].some(k=>!['type','round','race','part','season','q','team','category','view','session','limit','rule'].includes(k)))return null;
 const labels:Record<string,[string,string]>={home:['围场首页','Home'],teams:['车队','Teams'],upgrades:['赛车升级','Car upgrades'],championship:['冠军预测','Championship forecast'],calendar:['赛季赛历','Race calendar'],rules:['赛事规则','Rules'],methodology:['方法与数据','Methodology']};
 let title:string;
 if(parts[1]==='teams'&&parts[2]){
  if(parts.length!==4||parts[3]!=='upgrades'||!raw.data.constructors.some(t=>teamSlug(t.Constructor.constructorId)===parts[2]))return null;
  title=teamName(parts[2],locale)+' · '+labels.upgrades[locale==='zh'?0:1];
 }else{
  const name=parts[1]??'home';if(parts.length>2||!labels[name]||name==='upgrades')return null;
  title=labels[name][locale==='zh'?0:1];
 }
 const canonical=u.pathname+(u.searchParams.size?'?'+u.searchParams.toString():'');
 return {pageId:canonical,title,locale,version:digest({webOnly:true,pageId:canonical,hash:raw.hash}),snapshotId:raw.hash,dataAsOf:raw.data.asOf,fetchedAt:raw.data.fetchedAt,sources:[],webOnly:true};
}
export function retrieve(question:string,evidence:Evidence[],pageOnly:boolean){
 const tokens=[...new Intl.Segmenter('zh',{granularity:'word'}).segment(question.toLowerCase())].filter(s=>s.isWordLike).map(s=>s.segment);
 const scored=evidence.map((e,index)=>({e,index,score:tokens.reduce((n,t)=>n+Number((e.title+' '+e.text).toLowerCase().includes(t)),0)})).sort((a,b)=>b.score-a.score||a.index-b.index);
 const selected=pageOnly?scored:scored.filter(e=>e.score>0);
 let size=0;return selected.filter(({e})=>{if(size+e.text.length>16000)return false;size+=e.text.length;return true;}).slice(0,6).map(x=>x.e);
}
