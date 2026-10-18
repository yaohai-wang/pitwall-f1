import {database} from '@/lib/storage';
import {getLiveSnapshot} from '@/lib/live/repository';
import type {LiveSnapshot} from '@/lib/live/types';
// The assistant reads only fields used by its registered evidence builders.
// Project in D1 so ordinary page metadata never decodes the entire season.
export async function assistantSnapshot(pageId:string){
 const parts=pageId.split('?')[0].split('/').filter(Boolean),module=parts[1]==='teams'?parts[3]:parts[1];
 const needsRaces=module==='drivers'||module==='results';
 const results="(SELECT json_group_array(json_object('positionText',json_extract(x.value,'$.positionText'),'position',json_extract(x.value,'$.position'),'points',json_extract(x.value,'$.points'),'status',json_extract(x.value,'$.status'),'Driver',json_object('driverId',json_extract(x.value,'$.Driver.driverId'),'givenName',json_extract(x.value,'$.Driver.givenName'),'familyName',json_extract(x.value,'$.Driver.familyName')),'Constructor',json_object('constructorId',json_extract(x.value,'$.Constructor.constructorId'),'name',json_extract(x.value,'$.Constructor.name')))) FROM json_each(r.value,'$.Results') x)";
 const races=needsRaces?`(SELECT json_group_array(json_object('round',json_extract(r.value,'$.round'),'raceName',json_extract(r.value,'$.raceName'),'date',json_extract(r.value,'$.date'),'Circuit',json_object('circuitName',json_extract(r.value,'$.Circuit.circuitName')),'Results',json(${results}))) FROM json_each(b.body,'$.data.races') r)` : "'[]'";
 const projection=`json_set(b.body,'$.data.races',json(${races}),'$.data.qualifying',json('[]'),'$.data.sprints',json('[]'),'$.data.schedule',json('[]'))`;
 const row=await database().prepare(`SELECT ${projection} AS body,json_extract((SELECT body FROM data_blobs WHERE hash=json_extract(p.manifest,'$."status.json"')),'$.error') AS error FROM live_pointer l JOIN publications p ON p.version=l.version JOIN data_blobs b ON b.hash=json_extract(p.manifest,'$."snapshot.json"') WHERE l.id='live'`).first<{body:string;error:string|null}>();
 if(!row)return getLiveSnapshot();
 const snapshot=JSON.parse(row.body) as LiveSnapshot;
 return {snapshot,stale:Date.now()-Date.parse(snapshot.data.fetchedAt)>2*60*60*1000||!!row.error,error:row.error};
}
