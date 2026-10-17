import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {teams} from '../../../src/config/team-themes.ts';
const root = new URL('../../../', import.meta.url);
const inputs = ['data/live/snapshot.json','data/live/news.json','data/live/upgrades.json','data/live/upgrade-packages.json','data/rules/2026.json','src/config/official-assets.json','src/config/driver-portraits.json','src/config/technical-car-photos.json'];
// Read only literal display-name maps from the shared locale module. Never evaluate it.
function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return ts.isNumericLiteral(node) ? +node.text : node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(p=>[p.name.text,literal(p.initializer)]));
  throw Error('Unsupported display-name literal');
}
export async function buildData() {
  const raw = await Promise.all(inputs.map(p=>readFile(new URL(p,root),'utf8')));
  const [snapshot,news,upgrades,packages,rules,assets,portraits,technical] = raw.map(JSON.parse);
  const text = await readFile(new URL('src/lib/live/locale.ts',root),'utf8');
  const tree = ts.createSourceFile('locale.ts',text,ts.ScriptTarget.Latest,true);
  const names = {};
  for (const statement of tree.statements) if (ts.isVariableStatement(statement)) for (const d of statement.declarationList.declarations) if (['teamNames','drivers','races','circuits','bases'].includes(d.name.text)) names[d.name.text]=literal(d.initializer);
  const payload = {snapshot,news,upgrades,packages,rules,assets,portraits,technical,names,
    // The shared theme file contains DEMO stats. Explicitly whitelist visual fields only.
    themes: teams.map(({id,name,zh,short,color,base})=>({id,name,zh,short,color,base})),
    sources:inputs.map((path,i)=>({path,sha256:createHash('sha256').update(raw[i]).digest('hex')}))};
  await writeFile(new URL('prototype-data.json',import.meta.url),JSON.stringify(payload));
  return payload;
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {const d=await buildData();console.log(`Read-only adapter: ${d.snapshot.data.season} R${d.snapshot.data.round}; ${d.snapshot.prediction.modelVersion}`);}
