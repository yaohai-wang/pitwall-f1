'use client';
import {ChevronDown} from 'lucide-react';
import {usePathname,useRouter,useSearchParams} from 'next/navigation';

export default function FilterSelect({name,label,options,value}:{name:string;label:string;options:{value:string;label:string}[];value?:string}){
 const path=usePathname();
 const search=useSearchParams();
 const router=useRouter();
 return <label className="filter-label"><span>{label}</span><span className="select-control"><select aria-label={label} value={value??search.get(name)??options[0].value} onChange={e=>{const params=new URLSearchParams(search.toString());if(e.target.value)params.set(name,e.target.value);else params.delete(name);router.push(path+'?'+params.toString(),{scroll:false});}}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></span></label>;
}
