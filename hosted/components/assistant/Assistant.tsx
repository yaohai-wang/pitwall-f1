'use client';
import {createContext,useContext,useEffect,useRef,useState,useCallback} from 'react';
import {useLocale} from 'next-intl';
import {usePathname,useRouter,useSearchParams} from 'next/navigation';
import {MessageSquare,X,ArrowUpRight,ArrowUp,Square,Trash2} from 'lucide-react';
import type {Answer,ContextInfo,PageContext,Scope,Status} from '@/lib/assistant/types';
import './assistant.css';
import {RaceLights} from '../RaceLoader';
type PageInfo=Omit<PageContext,'sources'>;
type API={register:(page:PageInfo|null)=>void;open:(summary?:boolean)=>void};
const AssistantContext=createContext<API|null>(null);
const labels:Record<Status,[string,string]>={
 web_not_configured:['联网暂未连接','Web search is not connected'],
 web_unavailable:['暂时搜不到，稍后再试','Search unavailable. Try again later.'],
 web_limit:['联网次数用完了，稍后再试','Search limit reached. Try later.'],
 supported:['已依据来源回答','Answered from sources'],
 insufficient_evidence:['资料不足，可切换全站或联网','Not enough evidence. Try Site or Web.'],
 out_of_scope:['暂不支持这个问题','This question is outside the available scope.'],
 needs_clarification:['请说清车手、比赛或赛季','Specify a driver, race or season.'],
 data_stale:['页面已更新，请刷新','Page updated. Please refresh.'],
 not_configured:['AI 暂未连接','AI is not connected'],
 unavailable:['暂时没连上，稍后再试','Could not connect. Try again later.'],
 daily_limit:['今天次数用完了，明早9点恢复','Daily limit reached. Resets at 09:00 JST.'],
 rate_limited:['正在忙，稍后再试','Busy right now. Try again shortly.']
};
function briefWarning(warnings:string[],zh:boolean){
 if(warnings.some(w=>w.includes('已保存快照')||w.includes('saved snapshot')))return zh?'快照资料，非实时':'Saved evidence, not live';
 if(warnings.some(w=>w.includes('公开网页检索')||w.includes('this web search')))return zh?'联网资料，请核对来源':'Web evidence; check the sources';
 if(warnings.some(w=>w.includes('最相关的部分资料')||w.includes('most relevant evidence')))return zh?'仅参考相关资料':'Relevant evidence only';
 return [...warnings].sort((a,b)=>a.length-b.length)[0];
}
export function AssistantProvider({children}:{children:React.ReactNode}){
 const [page,setPage]=useState<PageInfo|null>(null),[opening,setOpening]=useState<{id:number;summary:boolean}|null>(null);
 const pathname=usePathname(),search=useSearchParams();const route=pathname+'?'+search.toString();
 const trigger=useRef<HTMLElement|null>(null);
 const open=useCallback((summary=false)=>{trigger.current=document.activeElement as HTMLElement;setOpening({id:Date.now(),summary});},[]);
 const register=useCallback((next:PageInfo|null)=>setPage(next),[]);
 return <AssistantContext.Provider value={{register,open}}>{children}{opening&&<PanelRoot key={route+opening.id} page={page} summary={opening.summary} close={()=>{setOpening(null);requestAnimationFrame(()=>{if(trigger.current?.isConnected)trigger.current.focus();});}}/>}</AssistantContext.Provider>;
}
export function AssistantTrigger(){const api=useContext(AssistantContext),zh=useLocale()==='zh';return api?<button className="assistant-trigger" onClick={()=>api.open()}><MessageSquare size={15}/>{zh?'AI 助手':'AI assistant'}</button>:null;}
export function PageAssistant({page}:{page:PageInfo|null}){
 const api=useContext(AssistantContext),register=api?.register,zh=useLocale()==='zh';
 useEffect(()=>{register?.(page);return()=>register?.(null);},[register,page]);
 return page&&api?<div className="page-assistant-entry"><button onClick={()=>api.open(true)}><MessageSquare size={15}/>{zh?'解读本页':'Explain this page'}<ArrowUpRight size={14}/></button></div>:null;
}
function PanelRoot({page,summary,close}:{page:PageInfo|null;summary:boolean;close:()=>void}){
 const [scope,setScope]=useState<Scope>(page?.webOnly?'web':'page_only');
 const effectiveScope=page?.webOnly?'web':scope;
 return <Panel key={(page?.version??'none')+effectiveScope} page={page} summary={summary} close={close} scope={effectiveScope} setScope={setScope}/>;
}
function Panel({page,summary,close,scope,setScope}:{page:PageInfo|null;summary:boolean;close:()=>void;scope:Scope;setScope:(value:Scope)=>void}){
 const zh=useLocale()==='zh',router=useRouter();const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLTextAreaElement>(null),controller=useRef<AbortController|null>(null),sequence=useRef(0),busy=useRef(false);
 const summaryText=zh?'总结本页':'Summarize this page';
 const dateLabel=(value:string)=>new Date(value).toLocaleString(zh?'zh-CN':'en-GB',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' UTC';
 const [context,setContext]=useState<ContextInfo|null>(null),[status,setStatus]=useState<Status|null>(page?null:'out_of_scope'),[loading,setLoading]=useState(false),[message,setMessage]=useState(summary?summaryText:''),[turns,setTurns]=useState<{question:string;result?:Answer}[]>([]),[cancelled,setCancelled]=useState(false);
 const lastQuestion=turns.at(-1)?.question??'';
 useEffect(()=>{const el=input.current;if(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight+2,142)+'px';}},[message]);
 const scroll=useRef<HTMLDivElement>(null),followBottom=useRef(true);
 useEffect(()=>{if(followBottom.current&&scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[turns,loading,status]);
 useEffect(()=>{const el=dialog.current;const trigger=document.activeElement as HTMLElement;el?.showModal();input.current?.focus();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{controller.current?.abort();el?.close();document.body.style.overflow=overflow;if(trigger?.isConnected)trigger.focus();};},[]);
 useEffect(()=>{
  const abort=new AbortController();
  if(!page)return()=>abort.abort();
  const query=new URLSearchParams({pageId:page.pageId,version:page.version,scope});
  fetch('/api/assistant/context?'+query,{signal:abort.signal}).then(async r=>{const body=await r.json() as ContextInfo & {status?:Status};if(!abort.signal.aborted){if(r.ok){setContext(body);if(!body.configured)setStatus('not_configured');else if(scope==='web'&&!body.webConfigured)setStatus('web_not_configured');}else setStatus(body.status??'unavailable');}}).catch(()=>{if(!abort.signal.aborted)setStatus('unavailable');});
  return()=>abort.abort();
 },[page,scope]);
 const send=async(text:string)=>{
  if(!context||!context.configured||(scope==='web'&&!context.webConfigured)||busy.current||!text.trim())return;
  const abort=new AbortController();controller.current=abort;const id=++sequence.current;busy.current=true;
  setTurns(t=>[...t.slice(-9),{question:text}]);setLoading(true);setStatus(null);setCancelled(false);setMessage('');
  try{
   const r=await fetch('/api/assistant/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,contextId:context.contextId,requestId:crypto.randomUUID()}),signal:abort.signal});
   const body=await r.json() as Answer;if(sequence.current!==id||abort.signal.aborted)return;
   if(r.ok&&body.context)setTurns(t=>t.map((turn,index)=>index===t.length-1?{...turn,result:body}:turn));else setStatus(body.status??'unavailable');
  }catch{if(!abort.signal.aborted&&sequence.current===id)setStatus('unavailable');}
  finally{if(sequence.current===id){busy.current=false;setLoading(false);}}
 };
 const stop=()=>{controller.current?.abort();sequence.current++;busy.current=false;setLoading(false);setCancelled(true);};
 const last=turns.at(-1)?.result;
 const suggestions=scope==='web'?(zh?['最新升级消息','近期围场新闻','技术规则解读']:['Latest upgrades','Paddock news','Explain a rule']):(zh?['总结本页','比较积分','数据是哪天的']:['Summarize this page','Compare points','How recent is this?']);
 const modes:Scope[]=context?.scopes??[];
 const scopeLabels:Record<Scope,string>={page_only:zh?'本页':'Page',site_only:zh?'全站':'Site',web:zh?'联网':'Web'};
 return <dialog ref={dialog} className="assistant-panel" aria-labelledby="assistant-title" onCancel={close} onKeyDown={e=>{if(e.key!=='Tab')return;const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),textarea,a[href],summary,[tabindex="0"]')).filter(node=>node.getClientRects().length>0);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}>
  <header className="assistant-heading"><h2 id="assistant-title">{zh?'AI 助手':'AI assistant'}</h2><div className="assistant-heading-actions">{turns.length>0&&<button className="icon-button" aria-label={zh?'清空对话':'Clear conversation'} title={zh?'清空对话':'Clear conversation'} disabled={loading} onClick={()=>{setTurns([]);setStatus(null);setCancelled(false);input.current?.focus();}}><Trash2 size={17}/></button>}<button className="icon-button" aria-label={zh?'关闭助手':'Close assistant'} onClick={close}><X size={20}/></button></div></header>
  <div className="assistant-context"><span className="assistant-page" title={page?.title}>{zh?'本页：':'Page: '}{page?.title??(zh?'暂无资料':'No evidence')}</span><div className="assistant-scopes" data-scope={scope} role="group" aria-label={zh?'资料范围':'Evidence scope'}><i className="assistant-scope-slider" aria-hidden="true"/>{modes.map(mode=><button key={mode} type="button" aria-pressed={scope===mode} disabled={loading} onClick={()=>setScope(mode)}>{scopeLabels[mode]}</button>)}</div></div>
  <div ref={scroll} className="assistant-conversation" onScroll={e=>{const el=e.currentTarget;followBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;}} tabIndex={0} aria-label={zh?'对话内容':'Conversation'}>
   {!turns.length&&<div className="assistant-welcome"><span className="assistant-spark" aria-hidden="true">✧</span><h3>{zh?'与围场对话。':'A conversation with the paddock.'}</h3><p>{zh?'从本页开始，沿着证据追问。':'Start with this page. Follow the evidence.'}</p><div className="assistant-suggestions">{suggestions.map(q=><button key={q} disabled={!context||loading} onClick={()=>{setMessage(q);input.current?.focus();}}><span>{q}</span><ArrowUpRight size={16}/></button>)}</div></div>}
   {turns.map((turn,i)=><article className="assistant-turn" key={i}><p className="assistant-question">{turn.question}</p>{turn.result&&<><div className="assistant-answer">{turn.result.answer?<CitedAnswer result={turn.result}/>:labels[turn.result.status][zh?0:1]}</div>{(turn.result.sources.length>0||turn.result.search)&&<details className="assistant-sources"><summary>{zh?'来源':'Sources'} · {turn.result.sources.length}</summary>{turn.result.search&&<p className="assistant-note">{zh?'检索于：':'Retrieved: '}{dateLabel(turn.result.search.searchedAt)}</p>}{turn.result.sources.map(s=><div key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a><small>{s.kind==='web'?<>{s.publisher} · {s.publishedAt?(zh?'发布于：':'Published: ')+dateLabel(s.publishedAt):(zh?'未提供发布日期':'Publication date unavailable')}</>:s.dataAsOf&&dateLabel(s.dataAsOf)}</small><p>{s.text}</p></div>)}</details>}{turn.result.warnings.length>0&&<p className="assistant-note assistant-warning" title={turn.result.warnings.join(' ')}>{briefWarning(turn.result.warnings,zh)}</p>}</>}</article>)}
   <div role="status" aria-live="polite" className="assistant-state">{loading&&<RaceLights compact/>}{loading?(zh?'思考中…':'Thinking…'):status?labels[status][zh?0:1]:cancelled?(zh?'已取消，已发出的请求仍可能计次':'Cancelled. Sent requests may still count.'):null}</div>
   {(status==='data_stale'||last?.status==='data_stale')&&<button className="outline-button" onClick={()=>{router.refresh();close();}}>{zh?'刷新页面':'Refresh page'}</button>}
   {(!loading&&lastQuestion&&(status==='unavailable'||status==='web_unavailable'||status==='rate_limited'||last?.status==='unavailable'||last?.status==='web_unavailable'||last?.status==='rate_limited'))&&<button className="outline-button" onClick={()=>send(lastQuestion)}>{zh?'重试':'Retry'}</button>}
  </div>
  <form className="assistant-compose" onSubmit={e=>{e.preventDefault();void send(message);}}><div className="assistant-input-wrap"><textarea ref={input} id="assistant-message" aria-label={zh?'你的问题':'Your question'} rows={1} maxLength={1200} value={message} onChange={e=>setMessage(e.target.value)} placeholder={zh?'问点什么…':'Ask a question…'} onKeyDown={e=>{if(e.nativeEvent.isComposing||e.keyCode===229)return;if(e.key==='Enter'&&(!e.shiftKey||e.metaKey||e.ctrlKey)){e.preventDefault();void send(message);}}}/>{loading?<button type="button" className="assistant-send" aria-label={zh?'取消':'Cancel'} onClick={stop}><Square size={16}/></button>:<button className="assistant-send" aria-label={zh?'发送':'Send'} disabled={!context||!context.configured||(scope==='web'&&!context.webConfigured)||!message.trim()}><ArrowUp size={19}/></button>}</div>{message.length>1000&&<small className="assistant-count">{message.length}/1200</small>}</form>
 </dialog>;
}

function CitedAnswer({result}:{result:Answer}){
 // Keep every index in the original UTF-16 string. Citation text is opaque to
 // formatting, so removing markers can never shift an annotation's offsets.
 const citations=(result.citations??[]).flatMap(c=>{
  const index=result.sources.findIndex(s=>s.id===c.sourceId);
  return index<0?[]:[{...c,source:result.sources[index],number:index+1}];
 });
 const masked=result.answer.split('');
 for(const c of citations)for(let i=c.start;i<c.end;i++)masked[i]=' ';
 const syntax=masked.join(''),hidden=new Set<number>();
 for(const pattern of [/\*\*[\s\S]+?\*\*/g,/__[\s\S]+?__/g])for(const match of syntax.matchAll(pattern)){
  const start=match.index,end=start+match[0].length;
  for(const i of [start,start+1,end-2,end-1])hidden.add(i);
 }
 type Line={start:number;end:number};
 type Block={list:boolean;lines:Line[]};
 const blocks:Block[]=[];let block:Block|undefined,offset=0;
 for(const line of syntax.split('\n')){
  const end=offset+line.length;
  if(!result.answer.slice(offset,end).trim())block=undefined;
  else{
   const prefix=/^[ \t]*[-*·][ \t]+/.exec(line),list=!!prefix;
   if(!block||block.list!==list){block={list,lines:[]};blocks.push(block);}
   block.lines.push({start:offset+(prefix?.[0].length??0),end});
  }
  offset=end+1;
 }
 const text=(start:number,end:number)=>result.answer.slice(start,end).split('').filter((_,i)=>!hidden.has(start+i)).join('');
 const renderLine=({start,end}:Line)=>{
  const parts:React.ReactNode[]=[];let cursor=start;
  for(const c of citations){
   if(c.start<start||c.start>=end)continue;
   parts.push(text(cursor,c.start));
   parts.push(<a key={c.start} href={c.source.url} target="_blank" rel="noreferrer" title={c.source.title}>[{c.number}]</a>);
   cursor=c.end;
  }
  parts.push(text(cursor,end));return parts;
 };
 return <>{blocks.map(b=>b.list?<ul key={b.lines[0].start}>{b.lines.map(line=><li key={line.start}>{renderLine(line)}</li>)}</ul>:<p key={b.lines[0].start}>{b.lines.flatMap((line,i)=>i?['\n',...renderLine(line)]:renderLine(line))}</p>)}</>;
}
