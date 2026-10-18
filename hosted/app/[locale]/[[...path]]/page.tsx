import {getLatestWinner} from '@/lib/live/winner';
import {getIntroArt} from '@/config/art-manifest';
import {teamName,localizedSnapshot} from '@/lib/live/locale';
import {driverName} from '@/lib/live/types';
import {Suspense} from 'react';
import RealPages from '@/components/live/RealPages';
import '@/components/live/live.css';
import {isRealMode,getLiveSnapshot} from '@/lib/live/repository';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import type {Locale} from '@/lib/domain';
import {getTeam,getDriver,articles} from '@/lib/repository';
import {dictionary} from '@/lib/i18n';
import {Header,Footer} from '@/components/Shell';
import Intro from '@/components/Intro';
import RaceLoader from '@/components/RaceLoader';
import {Home,TeamShell,TeamOverview,TeamUpgrades,News,Article,Drivers,DriverProfile,Standings,Championship,Rules,Methodology,type Query} from '@/components/Pages';
interface Props{params:Promise<{locale:Locale;path?:string[]}>;searchParams:Promise<Query>}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale:requested,path=[]}=await params;const locale=requested==='en'?'en':'zh';const t=dictionary(locale);const real=isRealMode();
 const labels:Record<string,string>={home:t.home,teams:t.teams,overview:t.overview,upgrades:t.upgrades,news:t.news,results:t.results,drivers:t.drivers,standings:t.standings,championship:t.championship,rules:t.rules,methodology:t.methodology};
 let title=labels[path[0]]??(locale==='zh'?'围场智析':'PITWALL');
 if(path[0]==='teams'&&path[1])title=`${teamName(path[1],locale,getTeam(path[1])?.name??t.teams)} · ${labels[path[2]??'overview']??t.teams}`;
 if(path[0]==='drivers'&&path[1]){
  if(real){const result=await getLiveSnapshot();const driver=result&&localizedSnapshot(result.snapshot,locale).data.drivers.find(d=>d.Driver.driverId===path[1]);if(driver)title=driverName(driver.Driver);}
  else title=getDriver(path[1])?.name??t.drivers;
 }
 return {title:{absolute:(path.length?`${title} · ${real?'2026':(locale==='zh'?'演示':'DEMO')}`:(locale==='zh'?'驶入围场故事':'Race into the story'))+` · ${locale==='zh'?'围场智析':'PITWALL'}`},description:locale==='zh'?'围场新闻、各站升级分析、真实赛果与赛季冠军预测。':'Paddock news, race-by-race upgrade analysis, race results and championship forecasts.'};
}
export default async function Page({params,searchParams}:Props){const {locale,path=[]}=await params;const query=await searchParams;if(locale!=='zh'&&locale!=='en')notFound();const t=dictionary(locale);if(isRealMode()&&!path.length){const result=await getLiveSnapshot();const data=result?.snapshot.data;const winner=data?getLatestWinner(data):null;const driver=data?.races.flatMap(r=>r.Results??[]).find(r=>r.Driver.driverId===winner?.driverId)?.Driver;return <Suspense fallback={<RaceLoader locale={locale}/>}><Intro captureEnabled={process.env.PITWALL_INTRO_CAPTURE==='true'} mode="real" winner={winner} art={getIntroArt(data?.season??2026,winner?.teamId)} driverLabel={driver?driverName(driver):undefined}/></Suspense>;}if(isRealMode())return <><a className="skip-content" href="#main-content">{locale==='zh'?'跳至内容':'Skip to content'}</a><Suspense><Header mode="real"/></Suspense><div id="main-content" tabIndex={-1}><Suspense fallback={<RaceLoader locale={locale}/>}><RealPages locale={locale} path={path} query={query}/></Suspense></div><Footer mode="real"/></>;if(!path.length)return <Suspense fallback={<a href={`/${locale}/home`}>{t.enter}</a>}><Intro/></Suspense>;let content:React.ReactNode;
if((path[0]==='home'||path[0]==='teams')&&path.length===1)content=<Home locale={locale}/>;
else if(path[0]==='teams'&&path[1]){const team=getTeam(path[1]);if(!team||path.length>3)notFound();const tab=path[2]??'overview';const child=tab==='overview'?<TeamOverview team={team} locale={locale}/>:tab==='upgrades'?<TeamUpgrades team={team} locale={locale}/>:tab==='news'?<News team={team} locale={locale} query={query}/>:tab==='drivers'?<Drivers team={team} locale={locale}/>:null;if(!child)notFound();content=<TeamShell team={team} locale={locale} tab={tab}>{child}</TeamShell>;}
else if(path[0]==='news'&&path.length===1)content=<News locale={locale} query={query}/>;
else if(path[0]==='news'&&path.length===2){const article=articles.find(a=>a.id===path[1]);if(!article)notFound();content=<Article article={article} locale={locale}/>;}
else if(path[0]==='drivers'&&path.length===2){const driver=getDriver(path[1]);if(!driver)notFound();content=<DriverProfile driver={driver} locale={locale}/>;}
else if(path[0]==='standings'&&path.length===1)content=<Standings locale={locale} query={query}/>;
else if(path[0]==='championship'&&path.length===1)content=<Championship locale={locale} query={query}/>;
else if(path[0]==='rules'&&path.length===1)content=<Rules locale={locale} query={query}/>;
else if(path[0]==='methodology'&&path.length===1)content=<Methodology locale={locale}/>;
else notFound();
return <><a className="skip-content" href="#main-content">{locale==='zh'?'跳至内容':'Skip to content'}</a><Suspense><Header/></Suspense><div id="main-content" tabIndex={-1}><Suspense>{content}</Suspense></div><Footer/></>;}
