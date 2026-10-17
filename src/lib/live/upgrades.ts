import 'server-only';
import {readFile} from 'node:fs/promises';
import type {UpgradeSnapshot} from './upgrade-types';
export async function getUpgrades():Promise<UpgradeSnapshot> {
 try {const data=JSON.parse(await readFile('data/live/upgrades.json','utf8'));if(data.schemaVersion!==1||data.season!==2026||!Array.isArray(data.entries)||!Array.isArray(data.documents))throw Error('Invalid upgrades');return data;}
 catch {return {schemaVersion:1,season:2026,checkedAt:null,documents:[],entries:[],noUpdates:[],checks:[]};}
}
