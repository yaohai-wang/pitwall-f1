'use client';
import Link from 'next/link';
import {useEffect,useRef} from 'react';
export default function RefreshTabs({items,label,vertical=false}:{vertical?:boolean;items:{label:string;href:string;active:boolean}[];label:string}){
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{const root=ref.current;if(!root)return;const update=()=>{const active=root.querySelector<HTMLElement>('[aria-current="page"]'),slider=root.querySelector<HTMLElement>('.tab-slider');if(active&&slider){slider.style.width=active.offsetWidth+'px';slider.style.height=vertical?active.offsetHeight+'px':'';slider.style.transform=vertical?`translateY(${active.offsetTop}px)`:`translateX(${active.offsetLeft}px)`;}};update();const observer=new ResizeObserver(update);observer.observe(root);return()=>observer.disconnect();},[items,vertical]);
 return <nav className={vertical?"tabs rules-nav refresh-vertical-tabs":"tabs"} ref={ref} aria-label={label}><i className="tab-slider" aria-hidden="true"/>{items.map(item=><Link key={item.href} href={item.href} scroll={false} aria-current={item.active?'page':undefined}>{item.label}</Link>)}</nav>;
}
