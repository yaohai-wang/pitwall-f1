'use client';
import {teamName} from '@/lib/live/locale';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import type {Locale} from '@/lib/domain';
import type {UpgradeEntry,UpgradeLocation,UpgradePart} from '@/lib/live/upgrade-types';
import {locationNames} from '@/config/upgrade-parts';
import photos from '@/config/technical-car-photos.json';
interface Frame {imageUrl:string;sourceUrl:string;season:number;width:number;height:number;anchors:Partial<Record<UpgradeLocation,{x:number;y:number;occluded?:boolean}>>}
export default function UpgradeCarStage({teamId,locale,entries,reportedParts=[],selected,onSelect}:{teamId:string;locale:Locale;entries:UpgradeEntry[];reportedParts?:UpgradePart[];selected:UpgradePart;onSelect:(part:UpgradePart)=>void}) {
 const frame=(photos as Record<string,Frame>)[teamId],ref=useRef<HTMLImageElement>(null);
 const [failed,setFailed]=useState(false),zh=locale==='zh';
 useEffect(()=>{if(ref.current?.complete&&!ref.current.naturalWidth)setFailed(true);},[]);
 const groups=new Map<UpgradeLocation,{part:UpgradePart;entries:UpgradeEntry[]}>();
 for(const entry of entries){const key=entry.location??entry.part;const group=groups.get(key)??{part:entry.part,entries:[]};group.entries.push(entry);groups.set(key,group);}
 for(const part of reportedParts)if(!entries.some(e=>e.part===part))groups.set(part,{part,entries:[]});
 const markers=[...groups].map(([location,group])=>({location,...group,point:frame?.anchors[location],verified:true}));
 // An unreported selected component is a static locator, never an upgrade signal.
 if(!entries.some(e=>e.part===selected)&&!reportedParts.includes(selected))markers.push({location:selected,part:selected,entries:[],point:frame?.anchors[selected],verified:false});
 const visible=markers.filter(m=>m.point).sort((a,b)=>a.point!.x-b.point!.x);
 const labelPosition=(i:number)=>{const columns=i%2===0?Math.ceil(visible.length/2):Math.floor(visible.length/2);return {x:(Math.floor(i/2)+.5)/columns*100,y:i%2===0?9:93,columns};};
 return <div className="car-blueprint official-blueprint technical-reference">
  {!frame||failed?<div className="technical-photo-unavailable">{zh?'赛车参考照片暂不可用，请使用下方部件列表。':'Reference photo unavailable. Use the component list below.'}</div>:<div className="technical-photo-frame">
   <img ref={ref} className="technical-car-photo" src={frame.imageUrl} alt={`${frame.season} ${teamName(teamId,locale)} · ${zh?'官方车队页面赛道参考照片，展示前翼与车身':'track reference from the official team page, showing the front wing and body'}`} width={frame.width} height={frame.height} onError={()=>setFailed(true)}/>
   <div className="technical-photo-shade" aria-hidden="true"/>
   <svg className="upgrade-region-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{visible.map((m,i)=>{
    const {x,y}=labelPosition(i);
    return <g key={m.location} className={`${m.verified?'verified-region':'locator-region'} ${m.part===selected?'selected-region':''}`}><path d={`M ${m.point!.x} ${m.point!.y} L ${x} ${y<50?y+6:y-6} L ${x} ${y}`}/><ellipse className="upgrade-region-glow" cx={m.point!.x} cy={m.point!.y} rx={m.part==='frontWing'?8:5} ry={m.part==='floor'?3:5}/><circle className="upgrade-anchor" cx={m.point!.x} cy={m.point!.y} r=".65"/></g>;
   })}</svg>
   {visible.map((m,i)=><button key={m.location} type="button" className={`upgrade-callout ${m.verified?'is-updated':'is-locator'} ${m.part===selected?'is-selected':''}`} style={{'--label-x':`${labelPosition(i).x}%`,'--label-y':`${labelPosition(i).y}%`,'--label-columns':labelPosition(i).columns} as CSSProperties} onClick={()=>onSelect(m.part)} aria-pressed={m.part===selected} aria-label={`${locationNames[m.location][locale]} · ${m.verified?(zh?'本场已核验升级':'Verified update at this race'):(zh?'部件定位，未标记为升级':'Component locator, not a verified update')}`}><span className="callout-dot" aria-hidden="true"/><span className="callout-name">{locationNames[m.location][locale]}</span>{m.entries.length>1&&<small> ×{m.entries.length}</small>}{m.point?.occluded&&<small>{zh?'背面区域':'REAR AREA'}</small>}{!m.verified&&<small>{zh?'定位':'LOCATE'}</small>}</button>)}
  </div>}
 </div>;
}
