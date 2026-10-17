import type {LatestWinner} from '../domain';
import type {LiveData} from './types';
import {teamSlug} from './types';
import {raceName} from './locale';

export function getLatestWinner(data:LiveData):LatestWinner|null {
 const race=[...data.races].filter(r=>Number(r.season)===data.season&&r.Results?.some(x=>x.position==='1')).sort((a,b)=>Number(b.round)-Number(a.round))[0];
 const result=race?.Results?.find(x=>x.position==='1');
 if(!race||!result)return null;
 return {raceId:`${race.season}-${race.round}`,season:race.season,raceName:{zh:raceName(race.raceName,'zh'),en:raceName(race.raceName,'en')},raceDate:race.date,driverId:result.Driver.driverId,teamId:teamSlug(result.Constructor.constructorId),sourceUrl:race.url,asOf:data.asOf,resultStatus:'confirmed',sourceId:data.sourceId,fetchedAt:data.fetchedAt,verification:'verified'};
}
