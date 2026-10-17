'use client';
import {createContext,useContext,useEffect,useRef,useState,useCallback} from 'react';
import {useLocale} from 'next-intl';
import {usePathname,useRouter,useSearchParams} from 'next/navigation';
import {MessageSquare,X,ArrowUpRight} from 'lucide-react';
import type {Answer,ContextInfo,PageContext,Scope,Status} from '@/lib/assistant/types';
import './assistant.css';
import {RaceLights} from '../RaceLoader';
type PageInfo=Omit<PageContext,'sources'>;
type API={register:(page:PageInfo|null)=>void;open:(summary?:boolean)=>void};
const AssistantContext=createContext<API|null>(null);
const labels:Record<Status,[string,string]>={
 web_not_configured:['联网搜索尚未接通。完成搜索服务配置后即可使用；当前页面和本站资料问答仍可用。','Web search is not connected yet. Page and site questions remain available.'],web_unavailable:['联网检索暂时失败，请稍后重试。没有使用旧资料冒充搜索结果。','Web search failed. Please try again later; saved data was not substituted for search results.'],web_limit:['联网搜索额度已达到上限，请稍后再试。','The web search allowance has been reached. Please try again later.'],
 supported:['已依据来源回答','Answered from sources'],insufficient_evidence:['当前资料不足，无法确认。可明确选择更大的资料范围。','The selected evidence is insufficient. You can explicitly choose a wider scope.'],out_of_scope:['此请求超出已开放的页面或 F1 资料范围。','This request is outside the available page or F1 scope.'],needs_clarification:['请明确车手、比赛或赛季；每次提问独立依据当前资料。','Please specify the driver, race or season; each question uses the selected evidence independently.'],data_stale:['页面版本已更新或上下文已过期，请刷新页面后重试。','The page changed or the context expired. Refresh the page and try again.'],not_configured:['Luna 尚未接通，请配置 OpenAI 密钥并确认 API 计费。','Luna is not connected. Configure an OpenAI API key and confirm API billing.'],unavailable:['服务暂不可用，未返回未经校验的回答。请稍后重试。','The service is unavailable. No unvalidated answer was displayed. Try again later.'],daily_limit:['今日项目调用上限已用完。每日日本时间 09:00 重置。','The project daily call limit is reached. It resets at 00:00 UTC.'],rate_limited:['请求较频繁或模型正在使用中，请稍后重试。','Too many requests or the model is busy. Please try again later.']};
export function AssistantProvider({children}:{children:React.ReactNode}){
 const [page,setPage]=useState<PageInfo|null>(null),[opening,setOpening]=useState<{id:number;summary:boolean}|null>(null);
 const pathname=usePathname(),search=useSearchParams();const route=pathname+'?'+search.toString();
 const trigger=useRef<HTMLElement|null>(null);
 const open=useCallback((summary=false)=>{trigger.current=document.activeElement as HTMLElement;setOpening({id:Date.now(),summary});},[]);
 const register=useCallback((next:PageInfo|null)=>setPage(next),[]);
 return <AssistantContext.Provider value={{register,open}}>{children}{opening&&<PanelRoot key={route+opening.id} page={page} summary={opening.summary} close={()=>{setOpening(null);requestAnimationFrame(()=>{if(trigger.current?.isConnected)trigger.current.focus();});}}/>}</AssistantContext.Provider>;
}
export function AssistantTrigger(){const api=useContext(AssistantContext),zh=useLocale()==='zh';return api?<button className="assistant-trigger" onClick={()=>api.open()}><MessageSquare size={15}/>{zh?'智能助手':'AI assistant'}</button>:null;}
export function PageAssistant({page}:{page:PageInfo|null}){
 const api=useContext(AssistantContext),register=api?.register,zh=useLocale()==='zh';
 useEffect(()=>{register?.(page);return()=>register?.(null);},[register,page]);
 return page&&api?<div className="page-assistant-entry"><button onClick={()=>api.open(true)}><MessageSquare size={15}/>{page.webOnly?(zh?'联网询问':'Ask the web'):(zh?'智能解读本页':'Explain this page')}<ArrowUpRight size={14}/></button></div>:null;
}
function PanelRoot({page,summary,close}:{page:PageInfo|null;summary:boolean;close:()=>void}){
 const [scope,setScope]=useState<Scope>(page?.webOnly?'web':'page_only');
 const effectiveScope=page?.webOnly?'web':scope;
 return <Panel key={(page?.version??'none')+effectiveScope} page={page} summary={summary} close={close} scope={effectiveScope} setScope={setScope}/>;
}
function Panel({page,summary,close,scope,setScope}:{page:PageInfo|null;summary:boolean;close:()=>void;scope:Scope;setScope:(value:Scope)=>void}){
 const zh=useLocale()==='zh',router=useRouter();const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLTextAreaElement>(null),controller=useRef<AbortController|null>(null),sequence=useRef(0),busy=useRef(false);
 const summaryText=scope==='web'?(zh?'请检索本页主题相关的公开资料，附来源，并区分已确认消息和分析。':'Search public sources related to this page, cite sources and separate confirmed reporting from analysis.'):(zh?'请总结本页展示的资料，并指出不能从这些资料得出的结论。':'Summarize the evidence on this page and its limitations.');
 const dateLabel=(value:string)=>new Date(value).toLocaleString(zh?'zh-CN':'en-GB',{timeZone:'UTC',hour12:false})+(zh?' 世界协调时':' UTC');
 const [context,setContext]=useState<ContextInfo|null>(null),[status,setStatus]=useState<Status|null>(page?null:'out_of_scope'),[loading,setLoading]=useState(false),[message,setMessage]=useState(summary?summaryText:''),[turns,setTurns]=useState<{question:string;result?:Answer}[]>([]),[cancelled,setCancelled]=useState(false);
 const lastQuestion=turns.at(-1)?.question??'';
 const scroll=useRef<HTMLDivElement>(null),followBottom=useRef(true);
 useEffect(()=>{if(followBottom.current&&scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[turns,loading,status]);
 useEffect(()=>{const el=dialog.current;const trigger=document.activeElement as HTMLElement;el?.showModal();input.current?.focus();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{controller.current?.abort();el?.close();document.body.style.overflow=overflow;if(trigger?.isConnected)trigger.focus();};},[]);
 useEffect(()=>{
  const abort=new AbortController();
  if(!page)return()=>abort.abort();
  const query=new URLSearchParams({pageId:page.pageId,version:page.version,scope});
  fetch('/api/assistant/context?'+query,{signal:abort.signal}).then(async r=>{const body=await r.json();if(!abort.signal.aborted){if(r.ok){setContext(body);if(!body.configured)setStatus('not_configured');else if(scope==='web'&&!body.webConfigured)setStatus('web_not_configured');}else setStatus(body.status??'unavailable');}}).catch(()=>{if(!abort.signal.aborted)setStatus('unavailable');});
  return()=>abort.abort();
 },[page,scope]);
 const send=async(text:string)=>{
  if(!context||!context.configured||(scope==='web'&&!context.webConfigured)||busy.current||!text.trim())return;
  const abort=new AbortController();controller.current=abort;const id=++sequence.current;busy.current=true;
  setTurns(t=>[...t.slice(-9),{question:text}]);setLoading(true);setStatus(null);setCancelled(false);setMessage('');
  try{
   const r=await fetch('/api/assistant/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,contextId:context.contextId,requestId:crypto.randomUUID()}),signal:abort.signal});
   const body=await r.json();if(sequence.current!==id||abort.signal.aborted)return;
   if(r.ok&&body.context)setTurns(t=>t.map((turn,index)=>index===t.length-1?{...turn,result:body}:turn));else setStatus(body.status??'unavailable');
  }catch{if(!abort.signal.aborted&&sequence.current===id)setStatus('unavailable');}
  finally{if(sequence.current===id){busy.current=false;setLoading(false);}}
 };
 const stop=()=>{controller.current?.abort();sequence.current++;busy.current=false;setLoading(false);setCancelled(true);};
 const last=turns.at(-1)?.result;
 const suggestions=scope==='web'?[summaryText,zh?'本页车队最近有哪些已确认的升级消息？':'What confirmed upgrades has this team recently announced?',zh?'检索 2021 年阿布扎比大奖赛的规则争议，并区分事实和观点。':'Research the rules controversy at the 2021 Abu Dhabi Grand Prix, separating facts and opinions.']:[summaryText,zh?'比较本页展示的积分。':'Compare the points displayed on this page.',zh?'这些资料的时间是什么？':'What dates do these sources cover?'];
 return <dialog ref={dialog} className="assistant-panel" aria-labelledby="assistant-title" onCancel={close} onKeyDown={e=>{if(e.key!=='Tab')return;const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),textarea,a[href],summary,[tabindex="0"]')).filter(node=>node.getClientRects().length>0);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}>
  <header className="assistant-heading"><div><span className="eyebrow">{zh?'围场智析 / 智能解读':'PITWALL / AI'}</span><h2 id="assistant-title">{zh?'赛道助手':'Trackside assistant'}</h2></div><button className="icon-button" aria-label={zh?'关闭助手':'Close assistant'} onClick={close}><X size={20}/></button></header>
  <div className="assistant-context"><span>{zh?'正在参考':'Reading'}</span><strong>{scope==='web'?(zh?'互联网公开资料':'Public web sources'):(page?.title??(zh?'此页尚未开放解读':'This page is not registered'))}</strong><label>{zh?'资料范围':'Evidence scope'}<select value={scope} disabled={loading} onChange={e=>setScope(e.target.value as Scope)}>{!page?.webOnly&&<option value="page_only">{zh?'仅当前页面':'Current page only'}</option>}{context?.scopes.includes('site_only')&&<option value="site_only">{zh?'本站 F1 资料':'Site F1 evidence'}</option>}{(scope==='web'||context?.scopes.includes('web')||page?.webOnly)&&<option value="web">{zh?'联网搜索':'Search the web'}</option>}</select></label>{scope==='web'?<small>{zh?'按问题检索公开网页，附原文与时间。你的问题会发送给搜索服务。':'Search public pages with sources and dates. Your question is sent to the search service.'}</small>:page&&<small>{zh?'数据截止':'Data as of'} {page.dataAsOf.replace('T',' ').replace(/Z$/,zh?' 世界协调时':' UTC')} · {zh?'保存快照':'Saved snapshot'}</small>}</div>
  <div ref={scroll} className="assistant-conversation" onScroll={e=>{const el=e.currentTarget;followBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;}} tabIndex={0} aria-label={zh?'对话内容':'Conversation'}>
   {!turns.length&&<div className="assistant-empty"><h3>{scope==='web'?(zh?'从整个围场的公开报道中寻找答案。':'Find answers across public web sources.'):(zh?'从眼前的比赛资料开始。':'Start with the evidence.')}</h3><p>{scope==='web'?(zh?'可查近期报道、历史赛季和技术知识。搜索覆盖可索引的公开网页，不保证每个网站或全部内容都能读取。每次问题独立处理。':'Ask about recent reporting, past seasons and technical topics. Search covers indexed public pages, not every site or all content. Each question is independent.'):(zh?'依据页面资料解释与比较；回答附带来源。每次问题独立处理。':'Ask about the page, compare its data and follow the sources. Each question is handled independently.')}</p><div className="assistant-suggestions">{suggestions.map(q=><button key={q} disabled={!context||loading} onClick={()=>{setMessage(q);input.current?.focus();}}>{q}<ArrowUpRight size={14}/></button>)}</div></div>}
   {turns.map((turn,i)=><article className="assistant-turn" key={i}><p className="assistant-question">{turn.question}</p>{turn.result&&<><p className="assistant-answer">{turn.result.answer?<CitedAnswer result={turn.result}/>:labels[turn.result.status][zh?0:1]}</p>{turn.result.search&&<p className="assistant-note">{zh?'联网检索于：':'Web searched: '}{dateLabel(turn.result.search.searchedAt)}</p>}{turn.result.sources.length>0&&<details className="assistant-sources"><summary>{zh?'查看来源':'View sources'} · {turn.result.sources.length}</summary>{turn.result.sources.map(s=><div key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a><small>{s.kind==='web'?<>{s.publisher} · {s.publishedAt?(zh?'发布于：':'Published: ')+dateLabel(s.publishedAt):(zh?'未提供发布日期':'Publication date unavailable')}{s.retrievedAt&&<><br/>{zh?'检索于：':'Retrieved: '}{dateLabel(s.retrievedAt)}</>}</>:s.dataAsOf}</small><p>{s.text}</p></div>)}</details>}{turn.result.warnings.map(w=><p className="assistant-note" key={w}>{w}</p>)}</>}</article>)}
   <div role="status" aria-live="polite" className="assistant-state">{loading&&<RaceLights compact/>}{loading?(scope==='web'?(zh?'正在搜索公开网页、核对来源并生成回答…':'Searching the web, checking sources and generating…'):(zh?'正在核对资料并生成回答…':'Checking evidence and generating…')):status?labels[status][zh?0:1]:cancelled?(zh?'已取消；已发送的请求可能仍计入额度。':'Cancelled; an already-sent request may still count toward the allowance.'):null}</div>
   {(status==='data_stale'||last?.status==='data_stale')&&<button className="outline-button" onClick={()=>{router.refresh();close();}}>{zh?'刷新页面':'Refresh page'}</button>}
   {(!loading&&lastQuestion&&(status==='unavailable'||status==='web_unavailable'||status==='rate_limited'||last?.status==='unavailable'||last?.status==='web_unavailable'||last?.status==='rate_limited'))&&<button className="outline-button" onClick={()=>send(lastQuestion)}>{zh?'重试':'Retry'}</button>}
  </div>
  <form className="assistant-compose" onSubmit={e=>{e.preventDefault();void send(message);}}><label htmlFor="assistant-message">{zh?'你的问题':'Your question'}</label><textarea ref={input} id="assistant-message" rows={3} maxLength={1200} value={message} onChange={e=>setMessage(e.target.value)} placeholder={scope==='web'?(zh?'询问围场消息、历史或赛车技术…':'Ask about news, history or racing technology…'):(zh?'询问当前页面…':'Ask about this page…')} onKeyDown={e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();void send(message);}}}/><div><button type="button" disabled={loading||!turns.length} onClick={()=>{setTurns([]);setStatus(null);}}>{zh?'清空':'Clear'}</button><small>{message.length}/1200</small>{loading?<button type="button" onClick={stop}>{zh?'取消':'Cancel'}</button>:<button className="assistant-send" aria-label={zh?'发送':'Send'} disabled={!context||!context.configured||(scope==='web'&&!context.webConfigured)||!message.trim()}>{zh?'发送':'Send'} ↗</button>}</div><small>{zh?'Luna · 联网回答附来源':'Luna · Web answers include sources'}</small></form>
 </dialog>;
}

function CitedAnswer({result}:{result:Answer}){
 const parts:React.ReactNode[]=[];let cursor=0;
 for(const citation of result.citations??[]){
  const source=result.sources.find(s=>s.id===citation.sourceId);if(!source)continue;
  parts.push(result.answer.slice(cursor,citation.start));
  parts.push(<a key={citation.start} href={source.url} target="_blank" rel="noreferrer" title={source.title}>[{result.sources.indexOf(source)+1}]</a>);
  cursor=citation.end;
 }
 parts.push(result.answer.slice(cursor));return <>{parts}</>;
}
