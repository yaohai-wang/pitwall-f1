'use client';
import Link from 'next/link';
import {AssistantTrigger} from './assistant/Assistant';
import {usePathname,useSearchParams} from 'next/navigation';
import {useLocale,useTranslations} from 'next-intl';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {ArrowUpRight,CirclePause,CirclePlay,Menu,X} from 'lucide-react';
import {switchLocale} from '@/lib/i18n';
import {useHeaderPolish} from './useHeaderPolish';
import type {Locale} from '@/lib/domain';
export function Brand(){const zh=useLocale()==='zh';return <span className="brand"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span><span>{zh?'围场智析':'PITWALL'}<small>{zh?'速度背后的故事':'INTELLIGENCE'}</small></span></span>;}
export function Header({intro=false,mode='demo'}:{intro?:boolean;mode?:'real'|'demo'}){
 const t=useTranslations();const locale=useLocale() as Locale;const pathname=usePathname();const search=useSearchParams();
 const [menuPath,setMenuPath]=useState<string|null>(null);const menu=menuPath===pathname;
 const headerRef=useRef<HTMLElement>(null);const menuButton=useRef<HTMLButtonElement>(null);const navRef=useRef<HTMLElement>(null);const keyboardOpen=useRef(false);
 useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dataset.motion=localStorage.getItem('pitwall-motion')==='off'?'off':'on';localStorage.setItem('pitwall-locale',locale);document.cookie=`pitwall-locale=${locale};path=/;max-age=31536000;SameSite=Lax`;},[locale]);
 useEffect(()=>{
  if(!menu)return;
  if(keyboardOpen.current){navRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();keyboardOpen.current=false;}
  const dismiss=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setMenuPath(null);menuButton.current?.focus();}};
  const outside=(event:PointerEvent)=>{if(!headerRef.current?.contains(event.target as Node))setMenuPath(null);};
  document.addEventListener('keydown',dismiss);document.addEventListener('pointerdown',outside);
  return()=>{document.removeEventListener('keydown',dismiss);document.removeEventListener('pointerdown',outside);};
 },[menu]);
 useHeaderPolish(headerRef,navRef,pathname+'|'+locale+'|'+menu,mode==='real'&&!intro);
 const languageSearch=()=>{const params=new URLSearchParams(search.toString());if(intro){params.delete('replay');params.set('static','1');}return params.size?'?'+params.toString():'';};
 const segments=pathname.split('/').filter(Boolean);const teamId=segments[1]==='teams'?segments[2]:undefined;
 const upgradesPath=`/teams/${teamId??'ferrari'}/upgrades`;
 const items=[['home','/home'],['teams','/teams'],['standings','/standings?type=drivers'],['news','/news'],['upgrades',upgradesPath],...(mode==='real'?[['results','/results'],['championship','/championship']]:[])];
 const currentKey=teamId?(segments[3]==='upgrades'?'upgrades':'teams'):segments[1]==='drivers'?'teams':segments[1];
 return <header ref={headerRef} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMenuPath(null);}} data-mode={mode} className={'site-header '+(intro?'intro-header':'')}>
  <Link href={`/${locale}/home`} aria-label={locale==='zh'?'围场首页':'PITWALL home'}><Brand/></Link>
  {!intro&&<nav ref={navRef} id="primary-navigation" className={menu?'main-nav open':'main-nav'} aria-label={t('navigation')}>
   {items.map(([key,path])=><Link key={key} onClick={()=>setMenuPath(null)} href={`/${locale}${path}${key==='upgrades'&&teamId&&search.size?'?'+search.toString():''}`} className={currentKey===key?'active':''} aria-current={currentKey===key?(pathname===`/${locale}${path.split('?')[0]}`?'page':'location'):undefined}>{t(key)}</Link>)}
   {mode==='real'&&<i className="nav-indicator" aria-hidden="true"/>}
  </nav>}
  <div className="header-tools"><AssistantTrigger/><Link className="demo-label" href={`/${locale}/methodology`} title={mode==='real'?(locale==='zh'?'真实数据 · 来源与方法':'Race data · Sources and methodology'):t('demoNote')} aria-label={mode==='real'?(locale==='zh'?'2026 赛事数据':'2026 race data'):t('demoNote')}><i/>{mode==='real'?'2026':(locale==='zh'?'演示':'DEMO')}</Link>
   <div className="locale-switch">{(['zh','en'] as const).map(l=><Link key={l} onClick={()=>setMenuPath(null)} href={switchLocale(pathname,l,languageSearch())} className={l===locale?'active':''} aria-current={l===locale?'true':undefined} aria-label={locale==='zh'?(l==='zh'?'切换到中文':'切换到英文'):(l==='zh'?'Switch to Chinese':'Switch to English')}>{locale==='zh'?(l==='zh'?'中文':'英文'):(l==='zh'?'Chinese':'English')}</Link>)}</div>
   {intro?<Link className="skip" href={`/${locale}/home`}>{t('skip')}<ArrowUpRight size={14}/></Link>:<><MotionControl compact/><button ref={menuButton} className="icon-button menu-toggle" onClick={event=>{keyboardOpen.current=event.detail===0;setMenuPath(menu?null:pathname);}} aria-label={t('menu')} aria-controls="primary-navigation" aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></>}
  </div>
 </header>;
}
export function Footer({mode='demo'}:{mode?:'real'|'demo'}){const t=useTranslations();const locale=useLocale();return <footer className="site-footer"><div><Brand/><p>{t('copyright')}</p></div><div className="footer-links"><MotionControl/><Link href={`/${locale}/methodology`}>{t('methodology')} ↗</Link>{<Link href={`/${locale}?replay=1`}>{t('replay')} ↗</Link>}<p>{mode==='real'?(locale==='zh'?'真实赛果 · 本地统计预测 · 独立车迷项目':'Race data · Local statistical forecast · Independent fan project'):t('footer')}</p><small>© 2026 {locale==='zh'?'围场智析':'PITWALL INTELLIGENCE'} · {locale==='zh'?(mode==='real'?'赛事数据版':'概念演示版'):(mode==='real'?'RACE DATA EDITION':'CONCEPT EDITION')}</small></div></footer>;}

function subscribeMotion(callback:()=>void){window.addEventListener('pitwall-motion',callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener('pitwall-motion',callback);window.removeEventListener('storage',callback);};}
function readMotion(){return localStorage.getItem('pitwall-motion')!=='off';}
function MotionControl({compact=false}:{compact?:boolean}){const t=useTranslations();const enabled=useSyncExternalStore(subscribeMotion,readMotion,()=>true);const toggle=()=>{localStorage.setItem('pitwall-motion',enabled?'off':'on');document.documentElement.dataset.motion=enabled?'off':'on';window.dispatchEvent(new Event('pitwall-motion'));};return <button className={compact?'icon-button motion-toggle':'footer-motion'} onClick={toggle} aria-label={t(enabled?'motion':'motionOn')} aria-pressed={!enabled} title={t(enabled?'motion':'motionOn')}>{enabled?<CirclePause size={17}/>:<CirclePlay size={17}/>} {!compact&&t(enabled?'motion':'motionOn')}</button>;}
