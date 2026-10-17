export type Scope = 'page_only' | 'site_only';
export type Status = 'supported' | 'insufficient_evidence' | 'out_of_scope' | 'needs_clarification' | 'data_stale' | 'not_configured' | 'unavailable' | 'daily_limit' | 'rate_limited';
export interface Evidence {id:string; title:string; url:string; text:string; dataAsOf:string; version:string}
export interface PageContext {pageId:string; title:string; locale:'zh'|'en'; version:string; snapshotId:string; dataAsOf:string; fetchedAt:string; sources:Evidence[]}
export interface ContextInfo extends Omit<PageContext,'sources'> {contextId:string; scopes:Scope[]; configured:boolean; live:false}
export interface Answer {requestId:string; status:Status; answer:string; effectiveScope:Scope; context:Omit<PageContext,'sources'>; sources:Evidence[]; dataAsOf:string; warnings:string[]}
