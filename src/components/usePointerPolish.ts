'use client';
import {useEffect,type RefObject} from 'react';

/** One frame per pointer update; no animation loop survives pointer exit. */
export function usePointerPolish(root:RefObject<HTMLElement|null>,selector:string,enabled=true,tilt=false){
 useEffect(()=>{
  const host=root.current;if(!host||!enabled)return;
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,target:HTMLElement|null=null;
  const allowed=()=>fine.matches&&!reduced.matches&&localStorage.getItem('pitwall-motion')!=='off';
  const reset=()=>{cancelAnimationFrame(frame);frame=0;if(target){target.removeAttribute('data-pointer-lit');for(const name of ['--spot-x','--spot-y','--poster-tilt'])target.style.removeProperty(name);}target=null;};
  const move=(event:PointerEvent)=>{
   if(event.pointerType!=='mouse'||!allowed()){reset();return;}
   const surface=(event.target as Element).closest<HTMLElement>(selector);
   if(!surface||!host.contains(surface)){reset();return;}
   if(target!==surface){reset();target=surface;}
   const x=event.clientX,y=event.clientY;cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{frame=0;if(!target)return;const box=target.getBoundingClientRect();target.style.setProperty('--spot-x',`${x-box.left}px`);target.style.setProperty('--spot-y',`${y-box.top}px`);target.dataset.pointerLit='true';if(tilt)target.style.setProperty('--poster-tilt',`${Math.max(-2.5,Math.min(2.5,(x-box.left)/box.width*5-2.5))}deg`);});
  };
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',reset);host.addEventListener('focusin',reset);
  window.addEventListener('pitwall-motion',reset);window.addEventListener('storage',reset);fine.addEventListener('change',reset);reduced.addEventListener('change',reset);
  return()=>{reset();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',reset);host.removeEventListener('focusin',reset);window.removeEventListener('pitwall-motion',reset);window.removeEventListener('storage',reset);fine.removeEventListener('change',reset);reduced.removeEventListener('change',reset);};
 },[root,selector,enabled,tilt]);
}
