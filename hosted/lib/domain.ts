export type Locale = 'zh' | 'en';
export type Localized = {zh: string; en: string};
export type DataMode = 'demo' | 'real';
export type Verification = 'demo' | 'verified' | 'unverified';
export interface Provenance {sourceId: string; sourceUrl: string | null; asOf: string; fetchedAt: string; verification: Verification}
export interface Team {id: string; name: string; zh: string; short: string; color: string; hue: number; rank: number; points: number; wins: number; probability: number; base: string}
export interface Driver {id: string; name: string; number: number; teamId: string; rank: number; points: number; wins: number; podiums: number; probability: number}
export interface SeasonEntry {driverId: string; teamId: string; season: string; validFrom: string; validTo: string | null}
export interface LatestWinner extends Provenance {raceId: string; season: string; raceName: Localized; raceDate: string; driverId: string; teamId: string; resultStatus: 'demo' | 'confirmed'}
export interface NewsArticle extends Provenance {id: string; teamId: string; driverId: string; category: string; title: Localized; summary: Localized; publishedAt: string}
export type PartId = 'front-wing'|'floor'|'floor-edge'|'diffuser'|'sidepod'|'rear-wing'|'suspension'|'cooling'|'power-unit'|'other-part';
export interface Impact {dimension: Localized; direction: 'positive'|'negative'|'mixed'|'unknown'; evidenceLevel: 'low'|'medium'|'high'; explanationZh: string; explanationEn: string; sourceIds: string[]}
export interface Upgrade extends Provenance {id: string; teamId: string; raceId: string; packageId: string; part: PartId; title: Localized; status: 'planned'|'declared'|'testing'|'used'|'withdrawn'|'unknown'; version: string; installedDriverIds: string[]; changes: Localized; target: Localized; mechanism: Localized; tradeoff: Localized; validation: Localized; impacts: Impact[]; lapTimeGain: number | null; publishedAt: string; analyzedAt: string}
export type IntroState = 'loading'|'approach'|'drift'|'settle'|'ready'|'entering'|'skipped'|'reducedMotion'|'error';
