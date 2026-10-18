import {useMemo,useSyncExternalStore} from 'react';
const subscribe=(listener:()=>void)=>{window.addEventListener('popstate',listener);return()=>window.removeEventListener('popstate',listener);};
const snapshot=()=>location.pathname+location.search;
export function useLocation(){return useSyncExternalStore(subscribe,snapshot,snapshot);}
export function usePathname(){return useLocation().split('?')[0];}
export function useSearchParams(){const value=useLocation();return useMemo(()=>new URLSearchParams(value.split('?')[1]??''),[value]);}
export function navigate(href:string,replace=false,scroll=true){const url=new URL(href,location.href);if(url.origin!==location.origin){location.assign(url.href);return;}history[replace?'replaceState':'pushState']({},'',url);window.dispatchEvent(new PopStateEvent('popstate'));if(scroll)window.scrollTo(0,0);}
const router={push:(href:string,options?:{scroll?:boolean})=>navigate(href,false,options?.scroll!==false),replace:(href:string,options?:{scroll?:boolean})=>navigate(href,true,options?.scroll!==false),back:()=>history.back(),forward:()=>history.forward(),prefetch:()=>{},refresh:()=>window.dispatchEvent(new Event('pitwall-data-refresh'))};
export const useRouter=()=>router;
export function notFound():never{throw Error('page_not_found');}
export const redirect=(href:string)=>navigate(href,true);
