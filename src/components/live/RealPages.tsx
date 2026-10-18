import {getLiveSnapshot,getForecastHistory} from '@/lib/live/repository';
import {getUpgrades} from '@/lib/live/upgrades';
import {getUpgradeAnalysis} from '@/lib/live/upgrade-ai';
import {getUpgradePackages} from '@/lib/live/upgrade-packages';
import {getPaddockNews} from '@/lib/live/news';
import {getAIAnalysis} from '@/lib/live/ai';
import {resolveAssistantPage,enabled} from '@/lib/assistant/context';
import type {Locale} from '@/lib/domain';
import type {Query} from '../Pages';
import {LivePageDataProvider,type LivePageData} from './LivePageData';
import RealPageContent from './RealPageContent';
export default async function RealPages(props:{locale:Locale;path:string[];query:Query}){
 const {locale,path,query}=props,result=await getLiveSnapshot(),upgrades=await getUpgrades(),teamId=path[0]==='teams'?path[1]:undefined;
 const [news,history,analysis,upgradeAnalysis,packages]=await Promise.all([getPaddockNews(),getForecastHistory(),result?getAIAnalysis(result.snapshot):{state:'pending',analysis:null},path[2]==='upgrades'?getUpgradeAnalysis(upgrades):{state:'pending',records:{}},teamId?getUpgradePackages(upgrades,teamId):[]]);
 const params=new URLSearchParams(Object.entries(query).filter((entry):entry is [string,string]=>typeof entry[1]==='string'));
 const assistantPage=enabled()&&result?await resolveAssistantPage('/'+locale+'/'+path.join('/')+(params.size?'?'+params.toString():''),result.snapshot):null;
 const assistantInfo=assistantPage?{...assistantPage,sources:undefined}:null;
 const data:LivePageData={result,upgrades,news,history,analysis,upgradeAnalysis,packages,assistantInfo,assistantEnabled:enabled()};
 return <LivePageDataProvider data={data}><RealPageContent {...props}/></LivePageDataProvider>;
}
