/** Refresh only publicly exposed official media URLs; never downloads image files. */
import { writeFile } from 'node:fs/promises';

const origin = 'https://www.formula1.com';
const season = 2026;
const teamSlugs = {
  mclaren: 'mclaren', mercedes: 'mercedes', 'red-bull': 'red-bull-racing',
  ferrari: 'ferrari', williams: 'williams', 'racing-bulls': 'racing-bulls',
  'aston-martin': 'aston-martin', haas: 'haas', audi: 'audi',
  alpine: 'alpine', cadillac: 'cadillac',
};
async function getText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}
async function verifyImage(url) {
  const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(30000) });
  const type = response.headers.get('content-type') || '';
  if (!response.ok || !type.startsWith('image/')) throw new Error(`Invalid image ${response.status} ${type} ${url}`);
}
const listing = await getText(`${origin}/en/teams`);
const result = {};
for (const [team, slug] of Object.entries(teamSlugs)) {
  const sourceUrl = `${origin}/en/teams/${slug}`;
  if (!listing.includes(`/en/teams/${slug}`)) throw new Error(`Team absent from current official listing: ${slug}`);
  const html = await getText(sourceUrl);
  const urls = [...new Set(html.match(/https:\/\/media\.formula1\.com\/[^\s<>"\\)]+/g) || [])];
  const carUrl = urls.find(url => url.includes(`/f1/${season}/`) && url.endsWith('carright.webp'));
  const logoUrl = urls.find(url => /logo(?:light|dark|white|black)?\.webp$/.test(url));
  if (!carUrl || !logoUrl) throw new Error(`Official car/logo missing for ${team}`);
  await Promise.all([verifyImage(carUrl), verifyImage(logoUrl)]);
  result[team] = { season, carUrl, logoUrl, sourceUrl, checkedAt: new Date().toISOString() };
  console.log(`Verified ${team}`);
}
// Replace the manifest only after every team and remote image has been verified.
await writeFile(new URL('../src/config/official-assets.json', import.meta.url), `${JSON.stringify(result, null, 2)}\n`);
console.log(`Saved ${Object.keys(result).length} official team references.`);
