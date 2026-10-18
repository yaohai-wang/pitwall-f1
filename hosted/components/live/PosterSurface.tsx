'use client';
import {useRef,type CSSProperties,type ReactNode} from 'react';
import {usePointerPolish} from '../usePointerPolish';
import './poster-polish.css';
export default function PosterSurface({children,color}:{children:ReactNode;color:string}){
 const root=useRef<HTMLDivElement>(null);
 usePointerPolish(root,'.real-driver-card',true,true);
 return <div ref={root} className="driver-card real-driver-card polished-poster" style={{'--team':color} as CSSProperties}>{children}<i className="poster-spotlight" aria-hidden="true"/></div>;
}
