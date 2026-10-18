import type {Locale} from '@/lib/domain';

/** Compact display only; preserve the exact timestamp in the time element. */
export function AIDate({value,locale}:{value:string;locale:Locale}){
 const label=new Date(value).toLocaleDateString(locale==='zh'?'zh-CN':'en-GB',{timeZone:'UTC',month:'short',day:'numeric'});
 return <time dateTime={value} title={value}>{label}</time>;
}
