'use client';
import {createContext,useContext} from 'react';
import type {ReactNode} from 'react';
import type {LiveSnapshot,Prediction} from '@/lib/live/types';
import type {UpgradeSnapshot} from '@/lib/live/upgrade-types';
import type {UpgradeAnalysisCache} from '@/lib/live/upgrade-analysis';
import type {UpgradePackage} from '@/lib/live/upgrade-packages';
import type {PaddockArticle} from '@/lib/live/news';
import type {AIAnalysis} from '@/lib/live/ai';
import type {PageContext} from '@/lib/assistant/types';
export interface LivePageData {
 result:{snapshot:LiveSnapshot;stale:boolean;error:string|null}|null;
 upgrades:UpgradeSnapshot;upgradeAnalysis:UpgradeAnalysisCache;packages:UpgradePackage[];
 news:{checkedAt:string|null;status:string;articles:PaddockArticle[]};
 history:{hash:string;season:number;round:number;prediction:Prediction}[];
 analysis:{state:string;analysis:AIAnalysis|null};
 assistantEnabled:boolean;assistantInfo:Omit<PageContext,'sources'>|null;
}
const Context=createContext<LivePageData|null>(null);
export function LivePageDataProvider({data,children}:{data:LivePageData;children:ReactNode}){return <Context.Provider value={data}>{children}</Context.Provider>;}
export function useLivePageData(){const data=useContext(Context);if(!data)throw Error('Missing live page data');return data;}
