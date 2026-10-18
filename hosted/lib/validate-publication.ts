import {reviewedCommentary,validateAnalysis} from './live/editorial-record.mjs';
import type {DataSet} from './storage';
import {digest} from './storage';
import {teamSlug} from './live/types';
import type {LiveSnapshot} from './live/types';
import type {PaddockArticle} from './live/news';
import type {UpgradeSnapshot} from './live/upgrade-types';
import type {UpgradePackage} from './live/upgrade-packages';
import {isReviewedAnalysis,upgradeAnalysisKey,validateUpgradeAnalysis,type UpgradeAnalysisRecord} from './live/upgrade-analysis';
const check=(condition:unknown)=>{if(!condition)throw Error('invalid_publication');};
const bilingual=(x:{zh:string;en:string})=>check(x&&typeof x.zh==='string'&&x.zh.trim()&&typeof x.en==='string'&&x.en.trim());
const date=(x:string)=>check(Number.isFinite(Date.parse(x))&&Date.parse(x)<=Date.now()+60000);
const url=(x:string,host:string)=>{const u=new URL(x);check(u.protocol==='https:'&&u.hostname===host&&!u.username&&!u.password);};

// Structural and provenance gate only; editorial review is still performed against sources.
export function validatePublication(data:DataSet,patch:DataSet){
  const snapshot=data['snapshot.json'] as LiveSnapshot;
  const teams=new Set(snapshot.data.constructors.map(c=>teamSlug(c.Constructor.constructorId)));
  const drivers=new Set(snapshot.data.drivers.map(d=>d.Driver.driverId));
  if(patch['news.json']){
    const news=patch['news.json'] as {schemaVersion:number;articles:PaddockArticle[]};
    check(news.schemaVersion===1&&Array.isArray(news.articles));const ids=new Set();
    for(const a of news.articles){
      check(!ids.has(a.id));ids.add(a.id);
      check(a.teamIds.length&&a.teamIds.every(t=>teams.has(t))&&a.driverIds.every(d=>drivers.has(d)));
      check(['technical','team','driver','lineup','analysis'].includes(a.category));
      url(a.source.url,'www.formula1.com');url(a.source.imageUrl,'media.formula1.com');
      date(a.source.publishedAt);date(a.reviewedAt);bilingual(a.title);bilingual(a.summary);
      check(digest(a.source)===a.sourceHash&&a.reviewedHash===a.sourceHash);
      const candidates=(data['news-candidates.json'] as {candidates:{source:{url:string};sourceHash:string}[]})?.candidates??[];
      const latest=candidates.find(c=>c.source.url===a.source.url);
      if(latest)check(latest.sourceHash===a.sourceHash);
    }
  }
  const upgrades=data['upgrades.json'] as UpgradeSnapshot;
  if(patch['upgrades.json']){
    check(upgrades.schemaVersion===1&&upgrades.season===2026);const ids=new Set();
    for(const d of upgrades.documents){check(!ids.has(d.id)&&/^[a-f0-9]{64}$/.test(d.hash));ids.add(d.id);url(d.url,'www.fia.com');check(snapshot.data.schedule.some(r=>r.round===d.round));}
    const entries=new Set();
    for(const e of upgrades.entries){
      check(!entries.has(e.id));entries.add(e.id);
      const d=upgrades.documents.find(d=>d.id===e.documentId);
      check(d&&d.round===e.round&&teams.has(e.teamId)&&e.gain===null&&Number.isInteger(e.page)&&e.page>0);
      date(e.reviewedAt);for(const field of [e.title,e.changes,e.purpose])bilingual(field);
    }
    for(const n of upgrades.noUpdates){const d=upgrades.documents.find(d=>d.id===n.documentId);check(d&&d.round===n.round&&teams.has(n.teamId)&&n.page>0);check(!upgrades.entries.some(e=>e.teamId===n.teamId&&e.documentId===n.documentId&&e.sourceHash===n.sourceHash));}
  }
  if(patch['upgrade-packages.json']){
    const packages=patch['upgrade-packages.json'] as {season:number;packages:UpgradePackage[]};check(packages.season===2026);
    for(const p of packages.packages){
      check(teams.has(p.teamId)&&p.analyst?.trim()&&p.method?.trim()&&p.pages.length&&p.pages.every(n=>Number.isInteger(n)&&n>0));
      check(upgrades.documents.some(d=>d.id===p.documentId&&d.round===p.round));
      date(p.generatedAt);date(p.reviewedAt);bilingual(p.analysis.summary);
      for(const e of p.analysis.effects){bilingual(e.focus);bilingual(e.mechanism);bilingual(e.effect);}
    }
  }
  for(const [key,value] of Object.entries(patch))if(/^ai\/[a-f0-9]{64}\.json$/.test(key)){const r=value as Parameters<typeof reviewedCommentary>[0];check(['codex-reviewed','gpt-6-luna','@cf/qwen/qwen3-30b-a3b-fp8'].includes(r.model)&&key===`ai/${r.key}.json`&&/^[a-f0-9]{64}$/.test(r.snapshotHash));date(r.generatedAt);validateAnalysis(r.output,r.sourceId);if(r.model==='codex-reviewed'){check(reviewedCommentary(r,snapshot)&&key===`ai/${r.key}.json`);validateAnalysis(r.output,snapshot.data.sourceId);}}
  for(const [key,value] of Object.entries(patch))if(key.startsWith('ai/upgrades/')){
    const r=value as UpgradeAnalysisRecord;const e=upgrades.entries.find(e=>e.id===r.entryId);
    check(e&&isReviewedAnalysis(r)&&key===`ai/upgrades/${r.key}.json`&&['codex-reviewed','gpt-6-luna','@cf/qwen/qwen3-30b-a3b-fp8'].includes(r.model)&&r.key===upgradeAnalysisKey(e,r.model)&&r.sourceHash===e.sourceHash&&(r.model==='codex-reviewed'||r.draftOutput));
    validateUpgradeAnalysis(r.output,e!);
  }
}
