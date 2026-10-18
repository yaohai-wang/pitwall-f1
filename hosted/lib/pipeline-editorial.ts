import {publicationSnapshot} from './storage';
import {stageGet as get,stagePut as put,liveFile as live,stageBlob as blob,stageMany as many,publishArtifacts,fetchSource,nextTask as next,sourceHash as hash} from './pipeline';
import type {PipelineTask} from './pipeline';
import type {PaddockArticle} from './live/news';
type NewsCandidate={source:PaddockArticle['source'];sourceHash:string;fetchedAt:string};
type FiaEvent={race:LiveSnapshot['data']['schedule'][number];eventUrl:string;pdfs:{url:string;publishedLabel:string}[]};

import type {LiveSnapshot} from './live/types';
const decode=(s:string)=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(?:x([\da-f]+)|(\d+));/gi,(_,h,d)=>String.fromCodePoint(parseInt(h??d,h?16:10))).replace(/&lt;/g,'<').replace(/&gt;/g,'>');
// Scan bounded overlapping windows instead of allocating/parsing an entire news page.
async function scan(url:string,visit:(text:string)=>boolean|void,overlap=8192){
 const r=await fetchSource(url),reader=r.body!.getReader({mode:'byob'}) as ReadableStreamBYOBReader&{readAtLeast(n:number,view:Uint8Array):Promise<{value?:Uint8Array;done:boolean}>},decoder=new TextDecoder();let tail='',size=0;
 try{while(true){const {value,done}=await reader.readAtLeast(16384,new Uint8Array(16384));if(value){size+=value.length;if(size>6000000)throw Error('source_too_large');}
  const text=tail+decoder.decode(value,{stream:!done});if(visit(text)===true||done)break;tail=text.slice(-overlap);
 }}finally{await reader.cancel();}
}
export async function editorialStep(t:PipelineTask):Promise<PipelineTask|null>{switch(t.stage){case 'news-index':return editorialStep_news_index(t);case 'news-article':return editorialStep_news_article(t);case 'news-merge':return editorialStep_news_merge(t);case 'news-reviewed':return editorialStep_news_reviewed(t);case 'news-publish':return editorialStep_news_publish(t);case 'fia-index':return editorialStep_fia_index(t);case 'fia-event':return editorialStep_fia_event(t);case 'fia-check':return editorialStep_fia_check(t);case 'fia-publish':return editorialStep_fia_publish(t);default:throw Error('unknown_pipeline_stage');}}
async function editorialStep_news_index(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const urls=new Set<string>();await scan('https://www.formula1.com/en/latest',text=>{for(const m of text.matchAll(/href="(\/en\/latest\/article\/[^"<>]+)"/g)){const url='https://www.formula1.com'+decode(m[1]);if(!/(?:vote-for-|betting-|power-rankings-|winners-and-)/.test(url))urls.add(url);}return urls.size>=10;},1024);if(!urls.size)throw Error('news_index_changed');
  const saved=await live<{articles:{source:{url:string}}[]}>('news.json'),all=[...new Set([...urls,...saved.articles.map(a=>a.source.url)])].slice(0,65);await put(t.run,'news-urls',all);return next(t,'news-article');
 
}
async function editorialStep_news_article(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const urls=await get<string[]>(t.run,'news-urls'),url=urls[i];const source:{url:string;title?:string;description?:string;publishedAt?:string;imageUrl?:string}={url};
  await scan(url,text=>{for(const [field,name] of [['title','og:title'],['description','description'],['imageUrl','og:image']] as const){if(!source[field])source[field]=decode(text.match(new RegExp('<meta[^>]+(?:property|name)="'+name+'"[^>]+content="([^"]+)"'))?.[1]??'')||undefined;}source.publishedAt??=text.match(/"datePublished":"([^"]+)"/)?.[1];return !!(source.title&&source.description&&source.imageUrl&&source.publishedAt);});
  if(!source.title||!source.description||!source.imageUrl||!source.publishedAt||!Number.isFinite(Date.parse(source.publishedAt))||Date.parse(source.publishedAt)>Date.now()||new URL(source.imageUrl).hostname!=='media.formula1.com')throw Error('invalid_news_metadata');
  // Match the repository source contract's stable field order. Stream arrival
  // order must never make unchanged evidence look like a changed source.
  const canonical={url:source.url,title:source.title,description:source.description,publishedAt:source.publishedAt,imageUrl:source.imageUrl};
  await put(t.run,'news-item:'+String(i).padStart(3,'0'),{source:canonical,sourceHash:hash(JSON.stringify(canonical)),fetchedAt:t.started});return i+1<urls.length?{...t,index:i+1}:next(t,'news-merge');
 
}
async function editorialStep_news_merge(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const urls=await get<string[]>(t.run,'news-urls'),old=await live<{checkedAt:string;candidates:NewsCandidate[];failures:unknown[]}>('news-candidates.json'),map=new Map(old.candidates.map(c=>[c.source.url,c]));let changed=false;
  const items=await many<NewsCandidate>(t.run,'news-item:');if(items.length!==urls.length)throw Error('missing_news_page');for(const item of items){if(map.get(item.source.url)?.sourceHash===item.sourceHash)continue;map.set(item.source.url,item);changed=true;}
  if(changed)await blob(t.run,'news-candidates.json',{...old,checkedAt:t.started,candidates:[...map.values()],failures:[]});return next(t,'news-reviewed');
 
}
async function editorialStep_news_reviewed(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const saved=await live<{checkedAt:string;status:string;articles:PaddockArticle[]}>('news.json'),items=await many<NewsCandidate>(t.run,'news-item:');let changed=false;
  for(const item of items){const article=saved.articles.find(a=>a.source.url===item.source.url);if(article&&article.sourceHash!==item.sourceHash){article.source=item.source;article.sourceHash=item.sourceHash;changed=true;}}
  if(changed)await blob(t.run,'news.json',{...saved,checkedAt:t.started});return next(t,'news-publish');
 
}
async function editorialStep_news_publish(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;await publishArtifacts(t,undefined,['news.json','news-candidates.json']);return null;
}
async function editorialStep_fia_index(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const options=new Map<string,string>();await scan('https://www.fia.com/documents/formula-1',text=>{for(const m of text.matchAll(/<option value="([^"]*\/event\/[^\"]+)">([^<]+)<\/option>/g))options.set(decode(m[2]),new URL(m[1],'https://www.fia.com').href);return options.size>0&&text.indexOf('</select>',text.lastIndexOf('/event/'))>=0;},2048);if(!options.size)throw Error('fia_index_changed');await put(t.run,'fia-options',[...options]);await put(t.run,'fia-schedule',(await publicationSnapshot()).data.schedule);return next(t,'fia-event');
 
}
async function editorialStep_fia_event(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  const schedule=await get<LiveSnapshot['data']['schedule']>(t.run,'fia-schedule'),race=schedule[i],options=await get<[string,string][]>(t.run,'fia-options'),normalize=(s:string)=>s.toLowerCase().replace(/grand prix/g,'').replace(/[^a-z0-9]/g,''),name=({'Bahrain Grand Prix in Malaysia':'Bahrain Grand Prix','Barcelona Grand Prix':'Barcelona-Catalunya Grand Prix'} as Record<string,string>)[race.raceName]??race.raceName;
  const eventUrl=options.find(([s])=>normalize(s)===normalize(name))?.[1]??(name==='Barcelona-Catalunya Grand Prix'?'https://www.fia.com/documents/formula-1/event/Barcelona-Catalunya%20Grand%20Prix':null);if(!eventUrl)throw Error('fia_event_missing');
  const pdfs=new Map<string,{url:string;publishedLabel:string}>();let recognized=false;await scan(eventUrl,text=>{if(text.includes('document-row'))recognized=true;for(const row of text.matchAll(/<li class="document-row[^]*?<\/li>/g)){const href=row[0].match(/href="([^\"]+car_presentation_submissions[^\"]*\.pdf)"/i)?.[1];if(href&&href.includes('2026')){const url=new URL(href,'https://www.fia.com').href;pdfs.set(url,{url,publishedLabel:decode(row[0].match(/date-display-single">([^<]+)/)?.[1]??'')});}}},2048);if(!recognized)throw Error('fia_event_schema');
  await put(t.run,'fia-event:'+i,{race,eventUrl,pdfs:[...pdfs.values()]});return next(t,'fia-check',{index:i});
 
}
async function editorialStep_fia_check(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  // FIA does not support byte ranges or validators for these PDFs. A complete
  // 4 MB download exceeded Free CPU locally. Cloud discovers listing revisions;
  // Codex downloads/reviews only changed candidates and records the PDF SHA-256.
  const e=await get<FiaEvent>(t.run,'fia-event:'+i),old=await live<{events:Record<string,unknown>}>('fia-candidates.json');
  const source={round:e.race.round,raceName:e.race.raceName,eventUrl:e.eventUrl,documents:e.pdfs};
  const sourceHash=hash(JSON.stringify(source)),prior=old.events[e.race.round] as {sourceHash?:string}|undefined;
  if(prior?.sourceHash!==sourceHash){await blob(t.run,'fia-candidates.json',{events:{...old.events,[e.race.round]:{...source,sourceHash,checkedAt:t.started}}});return next(t,'fia-publish',{index:i});}
  const schedule=await get<unknown[]>(t.run,'fia-schedule');return i+1<schedule.length?next(t,'fia-event',{index:i+1}):next(t,'cleanup');
 
}
async function editorialStep_fia_publish(t:PipelineTask):Promise<PipelineTask|null>{const i=t.index??0,offset=t.offset??0;
  await publishArtifacts(t,undefined,['fia-candidates.json']);const schedule=await get<unknown[]>(t.run,'fia-schedule');return i+1<schedule.length?next(t,'fia-event',{index:i+1}):next(t,'cleanup');
 
}
