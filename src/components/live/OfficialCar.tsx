'use client';
import {teamName} from '@/lib/live/locale';
import {useState,useEffect,useRef} from 'react';
import assets from '@/config/official-assets.json';
import type {Locale} from '@/lib/domain';
export default function OfficialCar({teamId,locale,priority=false}:{teamId:string;locale:Locale;priority?:boolean}){
 const asset=(assets as Record<string,{carUrl:string;sourceUrl:string;season:number}>)[teamId];const [failed,setFailed]=useState(false);const ref=useRef<HTMLImageElement>(null);useEffect(()=>{if(ref.current?.complete&&ref.current.naturalWidth===0)setFailed(true);},[]);
 if(!asset||failed)return <div className="official-car-missing">{locale==='zh'?'正式赛车图片暂不可用':'Official car image unavailable'}</div>;
 return <img ref={ref} className="official-car" src={asset.carUrl} alt={`${asset.season} ${teamName(teamId,locale)} ${locale==='zh'?'官方赛车涂装':'official car livery'}`} width={1600} height={500} loading={priority?'eager':'lazy'} onError={()=>setFailed(true)}/>;
}
