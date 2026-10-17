export type Scope = 'page_only' | 'site_only' | 'web';
export type Status = 'supported' | 'insufficient_evidence' | 'out_of_scope' | 'needs_clarification' | 'data_stale' | 'not_configured' | 'unavailable' | 'daily_limit' | 'rate_limited' | 'web_not_configured' | 'web_unavailable' | 'web_limit';
export interface Evidence {id:string; title:string; url:string; text:string; dataAsOf:string; version:string; kind?:'web'; publishedAt?:string; retrievedAt?:string; publisher?:string}
export interface PageContext {pageId:string; title:string; locale:'zh'|'en'; version:string; snapshotId:string; dataAsOf:string; fetchedAt:string; sources:Evidence[]; webOnly?:boolean}
export interface ContextInfo extends Omit<PageContext,'sources'> {contextId:string; scopes:Scope[]; configured:boolean; webConfigured?:boolean; live:false}
export interface Answer {requestId:string; status:Status; answer:string; effectiveScope:Scope; context:Omit<PageContext,'sources'>; sources:Evidence[]; dataAsOf:string; warnings:string[]; citations?:Citation[]; search?:{provider:'Tavily'|'OpenAI';query:string;searchedAt:string}}

export interface Citation {start:number;end:number;sourceId:string}
