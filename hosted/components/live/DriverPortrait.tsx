'use client';
import {useEffect,useRef,useState} from 'react';
import portraits from '@/config/driver-portraits.json';
import type {Locale} from '@/lib/domain';
export default function DriverPortrait({id,name,locale,compact=false}:{id:string;name:string;locale:Locale;compact?:boolean}) {
 const asset=(portraits as Record<string,{imageUrl:string;imageSeason:number}>)[id];
 const [failed,setFailed]=useState(false);const ref=useRef<HTMLImageElement>(null);
 useEffect(()=>{if(ref.current?.complete&&!ref.current.naturalWidth)setFailed(true);},[]);
 if(!asset||failed)return <span className={compact?'portrait-avatar portrait-fallback':'driver-initial'} role="img" aria-label={`${name} · ${locale==='zh'?'照片暂不可用':'Portrait unavailable'}`}>{name.split(' ').map(n=>n[0]).join('')}</span>;
 return <img ref={ref} className={compact?'portrait-avatar':'driver-portrait'} src={asset.imageUrl} width={720} height={720} loading="lazy" alt={compact?'':`${name} · ${asset.imageSeason} ${locale==='zh'?'官方照片':'official portrait'}`} onError={()=>setFailed(true)}/>;
}
