import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../data/live/',import.meta.url),file=new URL('news.json',root),draftFile=new URL('news-candidates.json',root);
const read=async(url,fallback)=>{try{return JSON.parse(await readFile(url,'utf8'));}catch{return fallback;}};
const atomic=async(url,x)=>{await writeFile(new URL(url.href+'.tmp'),JSON.stringify(x,null,2)+'\n');await rename(new URL(url.href+'.tmp'),url);};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#(?:x([\da-f]+)|(\d+));/gi,(_,hex,dec)=>String.fromCodePoint(parseInt(hex??dec,hex?16:10))).replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const get=async(url)=>{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('source_http_'+r.status);return r.text();};
await mkdir(root,{recursive:true});const saved=await read(file,{schemaVersion:1,articles:[]}),old=await read(draftFile,{candidates:[]});
try{
 const html=await get('https://www.formula1.com/en/latest');
 const paths=[...new Set([...html.matchAll(/href="(\/en\/latest\/article\/[^"<>]+)"/g)].map(m=>'https://www.formula1.com'+decode(m[1])))].filter(url=>!/(?:vote-for-|betting-|power-rankings-|winners-and-)/.test(url)).slice(0,30);
 if(!paths.length)throw Error('news_index_changed');
 const urls=[...new Set([...paths,...saved.articles.map(a=>a.source.url)])],candidates=new Map(old.candidates.map(c=>[c.source.url,c]));const failures=[];
 for(const url of urls){
  if(new URL(url).hostname!=='www.formula1.com'||!new URL(url).pathname.startsWith('/en/latest/article/'))continue;
  try{const body=await get(url),meta=k=>{const m=body.match(new RegExp('<meta[^>]+(?:property|name)="'+k+'"[^>]+content="([^"]+)"'));return m?decode(m[1]):null;};
   const source={url,title:meta('og:title'),description:meta('description'),publishedAt:body.match(/"datePublished":"([^"]+)"/)?.[1],imageUrl:meta('og:image')};
   if(!source.title||!source.description||!source.imageUrl||!source.publishedAt||!Number.isFinite(Date.parse(source.publishedAt))||Date.parse(source.publishedAt)>Date.now())throw Error('invalid_news_metadata');
   if(new URL(source.imageUrl).hostname!=='media.formula1.com')throw Error('unknown_image_host');
   const sourceHash=createHash('sha256').update(JSON.stringify(source)).digest('hex');candidates.set(url,{source,sourceHash,fetchedAt:new Date().toISOString()});
   const article=saved.articles.find(a=>a.source.url===url);if(article&&article.sourceHash!==sourceHash){article.source=source;article.sourceHash=sourceHash;}
  }catch(e){failures.push({url,reason:e.message});}
 }
 const checkedAt=new Date().toISOString();await atomic(draftFile,{checkedAt,candidates:[...candidates.values()],failures});await atomic(file,{...saved,checkedAt,status:failures.length?'error':'ready'});
 console.log(JSON.stringify({state:failures.length?'partial':'ready',candidates:candidates.size,articles:saved.articles.length,errors:failures.length,failures}));
}catch{await atomic(file,{...saved,status:'error',checkedAt:new Date().toISOString()});console.log(JSON.stringify({state:'source_unavailable',preserved:saved.articles.length}));process.exitCode=1;}
