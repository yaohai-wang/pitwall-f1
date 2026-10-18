'use client';
import {useEffect,useId,useRef,useState,type CSSProperties,type MouseEvent} from 'react';
import Link from 'next/link';
import {usePathname,useRouter,useSearchParams} from 'next/navigation';
import {useLocale,useTranslations} from 'next-intl';
import gsap from 'gsap';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {Brand} from './Shell';
import RaceLoader from './RaceLoader';
import {teams} from '@/config/team-themes';
import {getIntroArt,type IntroArt} from '@/config/art-manifest';
import portraits from '@/config/driver-portraits.json';
import {switchLocale} from '@/lib/i18n';
import {contenderName,teamName} from '@/lib/live/locale';
import type {LatestWinner,Locale} from '@/lib/domain';
import './real-intro.css';

type State='loading'|'approach'|'braking'|'parked'|'ready'|'reducedMotion'|'error'|'entering';
export default function RealIntro({winner,art=getIntroArt(2026),driverLabel,captureEnabled=false}:{winner:LatestWinner|null;art?:IntroArt;driverLabel?:string;captureEnabled?:boolean}){
 const locale=useLocale() as Locale, t=useTranslations(), router=useRouter(), query=useSearchParams(), pathname=usePathname();
 const root=useRef<HTMLDivElement>(null), image=useRef<HTMLImageElement>(null), timeline=useRef<gsap.core.Timeline|null>(null), entered=useRef(false), initialized=useRef(false);
 const [state,setState]=useState<State>('loading'),[failed,setFailed]=useState(false),[portraitFailed,setPortraitFailed]=useState(false);
 const blurId=useId().replaceAll(':','');
 const hasCar=!!winner&&!art.pending&&!!art.parked&&!!art.metadata&&!failed;
 const color=teams.find(team=>team.id===winner?.teamId)?.color??'#b7c2c8';
 const portrait=winner?(portraits as Record<string,{imageUrl:string;imageSeason:number}>)[winner.driverId]:undefined;
 const racePlace=winner?.raceName.en.replace(/ Grand Prix$/i,'')??'PITWALL';
 const languageSearch=()=>{const p=new URLSearchParams(query.toString());p.delete('replay');p.delete('stage');p.set('static','1');return '?'+p;};
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>media.matches||localStorage.getItem('pitwall-motion')==='off';
  document.documentElement.lang=locale;
  document.documentElement.dataset.motion=localStorage.getItem('pitwall-motion')==='off'?'off':'on';
  const stage=(process.env.NODE_ENV!=='production'||captureEnabled)?query.get('stage'):null;
  if(sessionStorage.getItem('pitwall-intro')==='seen'&&!initialized.current&&query.get('replay')!=='1'&&query.get('static')!=='1'&&!stage){router.replace(`/${locale}/home`);return;}
  initialized.current=true;sessionStorage.setItem('pitwall-intro','seen');
  let disposed=false,started=false;let timer:ReturnType<typeof setTimeout>;
  const ctx=gsap.context(()=>{},root);
  const settled=(fallback=false)=>ctx.add(()=>{
   timeline.current?.kill();
   gsap.set('.real-car',{xPercent:0,rotation:0,opacity:1,clearProps:'willChange'});
   gsap.set('.real-sharp,.real-contact,.real-horizon,.real-copy>*,.real-portrait-window,.real-ghost-race',{opacity:1,y:0});
   gsap.set('.real-blur,.real-brake,.real-dust,.real-speed,.real-sweep',{opacity:0});
   if(!disposed)setState(fallback?'error':reduced()?'reducedMotion':'ready');
  });
  const fallback=()=>{if(disposed||started)return;started=true;clearTimeout(timer);setFailed(true);settled(true);};
  const start=()=>{
   if(disposed||started)return;started=true;clearTimeout(timer);
   if(reduced()||query.get('static')==='1'){settled();return;}
   ctx.add(()=>{
    gsap.set('.real-car',{xPercent:-180,rotation:0,opacity:0,willChange:'transform,opacity'});
    gsap.set('.real-copy>*',{opacity:0,y:10});
    gsap.set('.real-portrait-window,.real-ghost-race',{opacity:0,y:12});
    const tl=gsap.timeline({onComplete:()=>{gsap.set('.real-car',{clearProps:'willChange'});if(!disposed)setState('ready');}});timeline.current=tl;
    tl.to('.real-horizon',{opacity:1,duration:.4},0)
     .fromTo('.real-speed',{xPercent:220,opacity:0},{xPercent:-250,opacity:.3,stagger:.1,duration:.5,ease:'none'},.05)
     .to('.real-speed',{opacity:0,duration:.2},.7)
     .call(()=>setState('approach'),[],.4)
     .to('.real-car',{opacity:1,duration:.12},.4)
     .to('.real-car',{xPercent:-8,duration:1.1,ease:'none'},.4)
     .to('.real-sharp',{opacity:1,duration:.65},.85)
     .to('.real-blur',{opacity:0,duration:.65},.85)
     .call(()=>setState('braking'),[],1.5)
     .to('.real-car',{xPercent:0,rotation:.8,duration:.9,ease:'expo.out'},1.5)
     .to('.real-contact',{opacity:1,duration:.7},1.5)
     .fromTo('.real-brake',{opacity:0},{opacity:.28,duration:.15},1.5)
     .to('.real-brake',{opacity:0,duration:.6},1.72)
     .fromTo('.real-dust',{opacity:0,scale:.8,x:0},{opacity:.13,scale:1.3,x:-30,duration:.35},1.5)
     .to('.real-dust',{opacity:0,x:-65,scale:1.6,duration:.55},1.85)
     .call(()=>setState('parked'),[],2.4)
     .to('.real-portrait-window,.real-ghost-race',{opacity:1,y:0,duration:.75,stagger:.08,ease:'power2.out'},2.2)
     .to('.real-car',{rotation:-.12,duration:.35,ease:'power2.out'},2.4)
     .to('.real-car',{rotation:0,duration:.45,ease:'sine.out'},2.75)
     .fromTo('.real-sweep',{xPercent:420,opacity:0},{xPercent:-120,opacity:.16,duration:.75,ease:'power2.inOut'},2.4)
     .to('.real-sweep',{opacity:0,duration:.12},3.08)
     .to('.real-copy>*',{opacity:1,y:0,duration:.4,stagger:.07,ease:'power2.out'},3.2);
    if(stage){const times:Record<string,number>={far:.2,arrival:1.25,approach:1.25,braking:1.75,drift:1.75,parked:2.85,text:3.95,ready:3.95};tl.seek(times[stage]??3.95,false).pause();}
   });
  };
  const node=image.current;
  if(!winner||art.pending||!art.parked||!art.metadata)fallback();
  else if(node?.complete){if(node.naturalWidth)start();else fallback();}
  else {node?.addEventListener('load',start);node?.addEventListener('error',fallback);timer=setTimeout(fallback,2500);}
  const disable=()=>{if(reduced()&&started)settled(failed);};
  media.addEventListener('change',disable);window.addEventListener('pitwall-motion',disable);
  return()=>{disposed=true;clearTimeout(timer);node?.removeEventListener('load',start);node?.removeEventListener('error',fallback);media.removeEventListener('change',disable);window.removeEventListener('pitwall-motion',disable);ctx.revert();timeline.current=null;};
 // Image failure removes the car without restarting the scene or session gate.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[locale,query,router,art,captureEnabled,winner]);
 const enter=(event:MouseEvent<HTMLButtonElement>)=>{
  if(entered.current)return;entered.current=true;setState('entering');timeline.current?.kill();
  if(event.detail===0||matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('pitwall-motion')==='off'){router.push(`/${locale}/home`);return;}
  timeline.current=gsap.timeline().to(root.current!.querySelector('.real-wipe'),{scaleX:1,duration:.3,ease:'power3.inOut'}).call(()=>router.push(`/${locale}/home`));
 };
 const ready=['ready','reducedMotion','error'].includes(state);
 const metadata=art.metadata;
 const vars={'--intro-team':color,'--rear-x':`${(metadata?.wheels.rear.normalizedCenter[0]??0)*100}%`,'--rear-y':`${(metadata?.wheels.rear.normalizedCenter[1]??0)*100}%`,'--front-x':`${(metadata?.wheels.front.normalizedCenter[0]??0)*100}%`,'--front-y':`${(metadata?.wheels.front.normalizedCenter[1]??0)*100}%`} as CSSProperties;
 return <div className="real-intro" data-variant="a3" data-cursor="off" data-state={state} data-car={hasCar?'official':'none'} ref={root} style={vars}>
  <header className="real-intro-header"><Link href={`/${locale}/home`} aria-label={locale==='zh'?'围场首页':'PITWALL home'}><Brand/></Link><div className="real-tools"><div className="locale-switch">{(['zh','en'] as const).map(l=><Link key={l} href={switchLocale(pathname,l,languageSearch())} className={l===locale?'active':''} aria-current={l===locale?'true':undefined} aria-label={locale==='zh'?(l==='zh'?'切换到中文':'切换到英文'):(l==='zh'?'Switch to Chinese':'Switch to English')}>{l==='zh'?'中文':'EN'}</Link>)}</div><Link className="skip" href={`/${locale}/home`}>{t('skip')}<ArrowUpRight size={14}/></Link></div></header>
  <div className="real-grain" aria-hidden="true"/><div className="real-horizon" aria-hidden="true"/>
  <main className="real-stage">
   <div className="real-ghost-race" aria-hidden="true">{racePlace}</div>
   {hasCar&&portrait&&!portraitFailed&&<div className="real-portrait-window"><img ref={node=>{if(node?.complete&&node.naturalWidth===0)setPortraitFailed(true);}} className="real-champion-portrait" src={portrait.imageUrl} onError={()=>setPortraitFailed(true)} alt={`${winner?contenderName(winner.driverId,driverLabel??winner.driverId,locale):''} · ${portrait.imageSeason} ${locale==='zh'?'官方画像':'official portrait'}`} width="720" height="2069"/></div>}
   <div className="real-speed-lines" aria-hidden="true"><i className="real-speed"/><i className="real-speed"/><i className="real-speed"/></div>
   {hasCar&&<button className="real-car arrival-car" onClick={enter} disabled={!ready} aria-label={t('enter')}>
    <svg className="real-filter" aria-hidden="true"><defs><filter id={blurId} x="-30%" width="160%"><feGaussianBlur stdDeviation="18 0"/></filter></defs></svg>
    <span className="real-contact" aria-hidden="true"/>
    <img className="real-blur" style={{filter:`url(#${blurId})`}} src={art.parked} width={metadata!.width} height={metadata!.height} alt="" aria-hidden="true"/>
    <img ref={image} className="real-sharp" src={art.parked} width={metadata!.width} height={metadata!.height} alt={locale==='zh'?`${teamName(winner!.teamId,locale)} 2026 官方侧视赛车图`:`${teamName(winner!.teamId,locale)} 2026 official side-view car`}/>
    <span className="real-highlight" style={{maskImage:`url("${art.parked}")`}} aria-hidden="true"><i className="real-sweep"/></span>
    <i className="real-brake" aria-hidden="true"/><i className="real-dust" aria-hidden="true"/>
   </button>}
   <section className="real-copy winner-card" aria-label={locale==='zh'?'分站正赛冠军':'Grand Prix winner'}>
    <p className="real-kicker">{winner?`${winner.season} ${winner.raceName[locale]} · ${locale==='zh'?'分站冠军':'RACE WINNER'}`:locale==='zh'?'2026 / 围场智析':'2026 / PITWALL INTELLIGENCE'}</p>
    <p className="real-race-display" aria-hidden="true">{racePlace}</p>
    <h1>{winner?(driverLabel??contenderName(winner.driverId,winner.driverId,locale)):'ENTER THE PADDOCK'}</h1>
    <p className="real-team"><i aria-hidden="true"/>{winner?`${locale==='zh'?contenderName(winner.driverId,driverLabel??winner.driverId,locale)+' · ':''}${teamName(winner.teamId,locale)} · ${winner.raceDate.replaceAll('-','.')}`:locale==='zh'?'赛季故事，由此开始':'THE SEASON STARTS HERE'}</p>
    <button className="real-enter" disabled={!ready} onClick={enter}><span>{t('enter')}<ArrowRight size={17}/></span></button>
   </section>
   {state==='loading'&&<div className="real-intro-loading"><RaceLoader locale={locale} compact label={locale==='zh'?'正在载入开场…':'Loading the intro…'}/></div>}
   <noscript><a href={`/${locale}/home`}>{t('enter')} →</a></noscript>
  </main><footer className="real-intro-footer"><span>PITWALL / {winner?.season??2026}</span><Link href={`/${locale}/methodology`}>{locale==='zh'?'素材与赛事来源':'IMAGERY & RACE SOURCES'} ↗</Link></footer><div className="real-wipe" aria-hidden="true"/>
 </div>;
}
