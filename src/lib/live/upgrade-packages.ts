import 'server-only';
import {readFile} from 'node:fs/promises';
import type {UpgradePart,UpgradeSnapshot} from './upgrade-types';
interface Text {zh:string;en:string}
export interface UpgradePackage {id:string;round:string;teamId:string;documentId:string;sourceHash:string;pages:number[];status:'submitted'|'season-start'|'no-updates';parts:UpgradePart[];components:string[];analyst:string;generatedAt:string;reviewedAt:string;method:string;analysis:{summary:Text;effects:{focus:Text;mechanism:Text;effect:Text}[];conditions?:Text;tradeoff?:Text;verification?:Text}}
export async function getUpgradePackages(data:UpgradeSnapshot,teamId:string):Promise<UpgradePackage[]>{try{const x=JSON.parse(await readFile('data/live/upgrade-packages.json','utf8'));if(x.season!==data.season)return [];return x.packages.filter((p:UpgradePackage)=>p.teamId===teamId&&data.documents.some(d=>d.id===p.documentId&&d.hash===p.sourceHash&&d.round===p.round));}catch{return [];}}
