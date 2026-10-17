/** Resolve portraits from official pages, never guess media asset paths. */
import {readFile, writeFile, rename} from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const {data} = JSON.parse(await readFile(new URL('data/live/snapshot.json', root), 'utf8'));
const origin = 'https://www.formula1.com';
async function page(url) {
  const r = await fetch(url, {signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw Error(`Source ${r.status}: ${url}`);
  return r.text();
}
const listing = await page(`${origin}/en/drivers`);
const links = [...new Set(listing.match(/\/en\/drivers\/[a-z-]+/g))];
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const portraits = {};
for (const {Driver: d} of data.drivers) {
  const suffix = '-' + normalize(d.familyName);
  const matches = links.filter(l => l.endsWith(suffix));
  let sourceUrl, imageSeason = data.season;
  if (matches.length === 1) sourceUrl = origin + matches[0];
  else if (d.driverId === 'tsunoda') {
    sourceUrl = `${origin}/en/results/2025/drivers/YUKTSU01/yuki-tsunoda`;
    imageSeason = 2025;
  } else throw Error(`No unique official driver page: ${d.driverId}`);
  const html = await page(sourceUrl);
  const urls = [...new Set(html.match(/https:\/\/media\.formula1\.com\/[^\s<>"\\)]+/g) || [])];
  const originalUrl = urls.find(u => u.includes(`/common/f1/${imageSeason}/`) && u.endsWith('right.webp') && !u.includes('fallbackdriverright.webp') ||
    u.includes(`/common/f1/${imageSeason}/`) && u.includes('/yuktsu01/') && u.endsWith('right.webp'));
  if (!originalUrl) throw Error(`Portrait missing: ${d.driverId}`);
  // Preserve the discovered asset path; request a larger archive rendition and
  // remove the provider's generic-driver fallback so outages remain observable.
  const imageUrl = originalUrl.replace(/c_lfill,w_\d+/, 'c_fill,w_720').replace(/\/d_common:[^/]+/, '');
  const check = await fetch(imageUrl, {method:'HEAD', signal:AbortSignal.timeout(30000)});
  if (!check.ok || !check.headers.get('content-type')?.startsWith('image/')) throw Error(`Invalid portrait: ${d.driverId}`);
  portraits[d.driverId] = {name:`${d.givenName} ${d.familyName}`, imageUrl, originalUrl, sourceUrl, imageSeason, checkedAt:new Date().toISOString()};
  console.log(`Verified ${d.driverId} (${imageSeason})`);
}
const target = new URL('src/config/driver-portraits.json', root);
await writeFile(new URL(target.href+'.tmp'), JSON.stringify(portraits,null,2)+'\n');
await rename(new URL(target.href+'.tmp'), target);
console.log(`Saved ${Object.keys(portraits).length} verified portraits.`);
