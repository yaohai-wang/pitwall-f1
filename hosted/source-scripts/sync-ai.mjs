import {readFile} from 'node:fs/promises';
import {syncWorkersAI} from './workers-ai.mjs';
const snapshot=JSON.parse(await readFile(new URL('../data/live/snapshot.json',import.meta.url),'utf8'));
console.log(JSON.stringify(await syncWorkersAI(snapshot)));
