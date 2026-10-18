'use client';
import {useState} from 'react';
import type {CSSProperties} from 'react';
export default function NewsImage({url,title,names,color,secondColor}:{url?:string;title:string;names:string;color:string;secondColor:string}){const [failed,setFailed]=useState(false);return <div className="news-image" style={{'--team':color,'--team2':secondColor} as CSSProperties}><div className="poster-fallback"><span>{names}</span></div>{url&&!failed&&<img src={url} alt={title} loading="lazy" onError={()=>setFailed(true)}/>}</div>;}
