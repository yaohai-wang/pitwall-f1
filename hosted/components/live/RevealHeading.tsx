'use client';
import {Children,cloneElement,isValidElement,useEffect,useRef,type ReactNode} from 'react';
import {useLocale} from 'next-intl';
import gsap from 'gsap';
import './heading-polish.css';
function headingText(children:ReactNode):string{return Children.toArray(children).map(child=>typeof child==='string'||typeof child==='number'?String(child):isValidElement<{children?:ReactNode}>(child)?child.type==='br'?' ':headingText(child.props.children):'').join('');}
function words(children:ReactNode,locale:string):ReactNode{
 const segmenter=new Intl.Segmenter(locale,{granularity:'word'});
 return Children.map(children,child=>{
  if(typeof child==='string')return Array.from(segmenter.segment(child)).map(({segment},i)=>/^\s+$/.test(segment)?segment:<span className="reveal-word" key={i}>{segment}</span>);
  if(isValidElement<{children?:ReactNode}>(child)&&child.props.children)return cloneElement(child,{},words(child.props.children,locale));
  return child;
 });
}
export default function RevealHeading({children,className}:{children:ReactNode;className?:string}){
 const locale=useLocale(),root=useRef<HTMLHeadingElement>(null),text=headingText(children);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const disabled=()=>reduced.matches||localStorage.getItem('pitwall-motion')==='off'||document.documentElement.dataset.input==='keyboard';
  const targets=node.querySelectorAll('.reveal-word');
  // Titles remain readable without JS. Only this one-time entrance is animated.
  const animation=disabled()?null:gsap.fromTo(targets,{opacity:.2,filter:'blur(5px)',y:4},{opacity:1,filter:'blur(0px)',y:0,duration:.42,stagger:{amount:.22},ease:'power2.out',clearProps:'opacity,filter,transform'});
  const settle=()=>{if(disabled())animation?.progress(1);};
  reduced.addEventListener('change',settle);window.addEventListener('pitwall-motion',settle);window.addEventListener('storage',settle);
  return()=>{animation?.kill();gsap.set(targets,{clearProps:'opacity,filter,transform'});reduced.removeEventListener('change',settle);window.removeEventListener('pitwall-motion',settle);window.removeEventListener('storage',settle);};
 },[locale,text]);
 return <h1 ref={root} className={className} aria-label={text}>{words(children,locale)}</h1>;
}
