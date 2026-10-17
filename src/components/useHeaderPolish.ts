'use client';
import {useEffect,type RefObject} from 'react';
import gsap from 'gsap';
import './header-polish.css';
export function useHeaderPolish(header:RefObject<HTMLElement|null>,nav:RefObject<HTMLElement|null>,route:string,enabled:boolean){
 useEffect(()=>{
  const host=header.current,navigation=nav.current,indicator=navigation?.querySelector<HTMLElement>('.nav-indicator');
  if(!enabled||!host||!navigation||!indicator)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),desktop=matchMedia('(min-width: 1101px)');
  let frame=0,disposed=false;
  const immediate=()=>reduced.matches||!desktop.matches||localStorage.getItem('pitwall-motion')==='off'||document.documentElement.dataset.input==='keyboard';
  const move=(link:HTMLElement|null,instant=false)=>{if(!link)return;gsap.killTweensOf(indicator);const position={x:link.offsetLeft,scaleX:link.offsetWidth,opacity:1};if(instant||immediate())gsap.set(indicator,position);else gsap.to(indicator,{...position,duration:.26,ease:'power2.out'});};
  const update=()=>move(navigation.querySelector<HTMLElement>('a.active'),true);
  const scroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{host.dataset.scrolled=String(scrollY>18);});};
  const keyboard=()=>{document.documentElement.dataset.input='keyboard';};
  const pointer=()=>{document.documentElement.dataset.input='pointer';};
  const click=(event:MouseEvent)=>{if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const link=(event.target as Element).closest<HTMLAnchorElement>('a');if(link&&navigation.contains(link))move(link,event.detail===0);};
  move(navigation.querySelector<HTMLElement>('a.active'),indicator.style.opacity!=='1');scroll();
  let size=`${navigation.clientWidth}:${navigation.clientHeight}`;
  const observer=new ResizeObserver(()=>{const next=`${navigation.clientWidth}:${navigation.clientHeight}`;if(next!==size){size=next;update();}});observer.observe(navigation);
  if(document.fonts.status==='loading')document.fonts.ready.then(()=>{if(!disposed)update();});
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('keydown',keyboard,true);window.addEventListener('pointerdown',pointer,true);window.addEventListener('pitwall-motion',update);window.addEventListener('storage',update);reduced.addEventListener('change',update);desktop.addEventListener('change',update);navigation.addEventListener('click',click);
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();gsap.killTweensOf(indicator);window.removeEventListener('scroll',scroll);window.removeEventListener('keydown',keyboard,true);window.removeEventListener('pointerdown',pointer,true);window.removeEventListener('pitwall-motion',update);window.removeEventListener('storage',update);reduced.removeEventListener('change',update);desktop.removeEventListener('change',update);navigation.removeEventListener('click',click);};
 },[header,nav,route,enabled]);
}
