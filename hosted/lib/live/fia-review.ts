import type {UpgradeSnapshot} from './upgrade-types';
export interface FiaCandidates {events:Record<string,{documents:{url:string;publishedLabel:string}[]}>}
export function currentFiaEvidence(data:UpgradeSnapshot,candidates:FiaCandidates):UpgradeSnapshot{
 const pending=new Set(Object.entries(candidates.events).filter(([round,event])=>event.documents.some(c=>!data.documents.some(d=>d.round===round&&d.url===c.url&&d.publishedLabel===c.publishedLabel))).map(([round])=>round));
 // A revised listing is not a verified PDF. Keep saved records on disk but do
 // not present the previous source as the current declaration/interpretation.
 return {...data,documents:data.documents.filter(d=>!pending.has(d.round)),checks:data.checks.map(c=>pending.has(c.round)?{...c,status:'review-pending' as const}:c)};
}
