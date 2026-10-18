import Link from 'next/link';
import type {CSSProperties,ReactNode} from 'react';
import type {Locale} from '@/lib/domain';
import {teams} from '@/config/team-themes';
import {teamSlug,type LiveData} from '@/lib/live/types';
import {displayTime} from '@/lib/live/locale';
import RevealHeading from './RevealHeading';
export const text=(locale:Locale,zh:string,en:string)=>locale==='zh'?zh:en;
export const palette=(id:string)=>teams.find(t=>t.id===teamSlug(id))??{color:'#cbb994',short:'CAD',name:'Cadillac',base:'SILVERSTONE'};
export const teamStyle=(id:string)=>({'--team':palette(id).color} as CSSProperties);
export const percent=(value:number,max:number)=>max?Math.max(0,Math.min(100,value/max*100)):0;
export function RefreshTitle({eyebrow,title,subtitle}:{eyebrow:string;title:string;subtitle:string}){return <div className="refresh-ui"><div className="title"><span className="eyebrow">{eyebrow}</span><div className="title-bottom"><div><RevealHeading>{title}</RevealHeading><p>{subtitle}</p></div></div></div></div>;}
export function SnapshotStatus({data,locale,stale}:{data:LiveData;locale:Locale;stale:boolean}){return <div className="refresh-ui refresh-status-row"><details className="status-wrap"><summary className="status"><i className="dot"/>{text(locale,stale?'已保存':'赛事数据',stale?'Saved':'Race data')} · R{data.round}<span className="desktop-status"> · {data.fetchedAt.slice(5,10)}</span></summary><div className="status-tip"><strong>{text(locale,stale?'快照已过更新窗口':'已保存赛事快照',stale?'Snapshot outside refresh window':'Saved race snapshot')}</strong><p>{text(locale,'来源：Jolpica-F1；更新失败时保留最近成功数据。','Source: Jolpica-F1. Failed updates retain the last valid data.')}</p><p>{text(locale,'采集于','Retrieved')} {displayTime(data.fetchedAt,locale)}<br/>{text(locale,'赛果截至','Results as of')} {data.asOf.slice(0,10)}</p><Link href={`/${locale}/methodology`}>{text(locale,'来源与方法','Sources & methodology')} ↗</Link></div></details></div>;}
export function SectionHead({title,eyebrow,children}:{title:string;eyebrow?:string;children?:ReactNode}){return <div className="section-head"><div>{eyebrow&&<span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>{children}</div>;}
export function Bar({value,max,color}:{value:number;max:number;color:string}){return <span className="bar" style={{'--value':percent(value,max)+'%','--team':color} as CSSProperties}><i/></span>;}
export function PointsChart({values,compact=false}:{values:number[];compact?:boolean}){return <div className={'points-chart '+(compact?'compact':'')} role="img" aria-label={values.map((v,i)=>`P${i+1}: ${v}`).join(', ')}>{values.map((v,i)=><div className="point-col" key={i}><b>{v}</b><i style={{'--height':percent(v,Math.max(...values))*.77+'%'} as CSSProperties}/><small>P{i+1}</small></div>)}</div>;}
