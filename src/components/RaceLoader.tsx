import type {CSSProperties} from 'react';
import type {Locale} from '@/lib/domain';
import './race-loader.css';
export function RaceLights({compact=false}:{compact?:boolean}){return <span className={'race-lights'+(compact?' compact':'')} aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i} style={{'--lamp':i} as CSSProperties}/>)}</span>;}
export default function RaceLoader({locale,compact=false,label}:{locale:Locale;compact?:boolean;label?:string}){return <div className={'race-loader'+(compact?' compact':'')} role="status" aria-live="polite"><RaceLights compact={compact}/><span>{label??(locale==='zh'?'正在载入围场…':'Loading the paddock…')}</span></div>;}
