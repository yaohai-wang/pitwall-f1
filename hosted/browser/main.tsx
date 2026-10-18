import Link from './Link';
import React,{Component,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {NextIntlClientProvider} from 'next-intl';
import {messages} from '../lib/i18n';
import {useLocation} from './navigation';
import {manifest,pageData} from './data';
import {LivePageDataProvider,type LivePageData} from '../components/live/LivePageData';
import RealPageContent from '../components/live/RealPageContent';
import {Header,Footer} from '../components/Shell';
import Intro from '../components/Intro';
import RaceLoader from '../components/RaceLoader';
import {AssistantProvider} from '../components/assistant/Assistant';
import {getLatestWinner} from '../lib/live/winner';
import {getIntroArt} from '../config/art-manifest';
import {driverName} from '../lib/live/types';
import '../app/globals.css';
import '../components/live/live.css';
class Boundary extends Component<{children:React.ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true};}render(){return this.state.error?<main className="page-container"><h1>页面暂不可用 / Page unavailable</h1><Link href="/zh/home">返回首页 / Home</Link></main>:this.props.children;}}
function App(){const url=useLocation(),[refresh,setRefresh]=useState(0),[loaded,setLoaded]=useState<{key:string;data:LivePageData}|null>(null),[failed,setFailed]=useState<string|null>(null);const [pathname,search='']=url.split('?'),parts=pathname.split('/').filter(Boolean),locale=parts[0]==='en'?'en':'zh',path=parts.slice(1),key=locale+'/'+path.join('/');
 useEffect(()=>{let stopped=false;void (async()=>{try{const m=await manifest(),data=await pageData(m,key.split('/').slice(1));if(!stopped){setLoaded({key,data});setFailed(null);}}catch{if(!stopped)setFailed(key);}})();return()=>{stopped=true;};},[key,refresh]);
 const assistantEnabled=loaded?.key===key&&loaded.data.assistantEnabled;
 useEffect(()=>{if(!assistantEnabled||!/^\/(zh|en)\//.test(pathname))return;const abort=new AbortController();fetch('/api/assistant/page?'+new URLSearchParams({pageId:pathname+(search?'?'+search:'')}),{signal:abort.signal,cache:'no-store'}).then(async r=>r.ok?await r.json() as LivePageData['assistantInfo']:null).then(info=>{if(!abort.signal.aborted)setLoaded(old=>old?.key===key?{...old,data:{...old.data,assistantInfo:info}}:old);}).catch(()=>{});return()=>abort.abort();},[assistantEnabled,key,pathname,search,refresh]);
 useEffect(()=>{let version:string|null=null,busy=false;const check=async()=>{if(busy||document.visibilityState!=='visible')return;busy=true;try{const m=await manifest();if(version&&version!==m.version)setRefresh(n=>n+1);version=m.version;}catch{}finally{busy=false;}};const timer=setInterval(check,60000),request=()=>setRefresh(n=>n+1);window.addEventListener('pitwall-data-refresh',request);document.addEventListener('visibilitychange',check);void check();return()=>{clearInterval(timer);window.removeEventListener('pitwall-data-refresh',request);document.removeEventListener('visibilitychange',check);};},[]);
 useEffect(()=>{document.documentElement.lang=locale;document.title=(locale==='zh'?'围场智析':'PITWALL')+' · 2026';},[locale,key]);
 const data=loaded?.key===key?loaded.data:null,snapshot=data?.result?.snapshot,winner=snapshot?getLatestWinner(snapshot.data):null,driver=snapshot?.data.races.flatMap(r=>r.Results??[]).find(r=>r.Driver.driverId===winner?.driverId)?.Driver;
 const content=failed===key?<main className="page-container"><h1>{locale==='zh'?'赛事快照暂不可用':'Snapshot unavailable'}</h1><button onClick={()=>setRefresh(n=>n+1)}>{locale==='zh'?'重试':'Retry'}</button></main>:!data?<RaceLoader locale={locale}/>:!path.length?<Intro mode="real" winner={winner} art={getIntroArt(2026,winner?.teamId)} driverLabel={driver?driverName(driver):undefined}/>:<LivePageDataProvider data={data}><RealPageContent locale={locale} path={path} query={Object.fromEntries(new URLSearchParams(search))}/></LivePageDataProvider>;
 // Keep the shell mounted while route data changes so focus and the active
 // navigation animation survive client navigation and assistant metadata loads.
 const body=path.length?<><a className="skip-content" href="#main-content">{locale==='zh'?'跳至内容':'Skip to content'}</a><Header mode="real"/><div id="main-content" tabIndex={-1}><Boundary key={key}>{content}</Boundary></div><Footer mode="real"/></>:<Boundary key={key}>{content}</Boundary>;
 return <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">{loaded?.data.assistantEnabled?<AssistantProvider>{body}</AssistantProvider>:body}</NextIntlClientProvider>;

}
createRoot(document.getElementById('root')!).render(<App/>);
