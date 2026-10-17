import 'server-only';
import {readFile} from 'node:fs/promises';
interface Text {zh:string;en:string}
export interface PaddockArticle {id:string;teamIds:string[];driverIds:string[];category:string;title:Text;summary:Text;source:{url:string;title:string;description:string;publishedAt:string;imageUrl:string};sourceHash:string;reviewedHash:string;reviewedAt:string;partial:boolean}
export async function getPaddockNews():Promise<{checkedAt:string|null;status:string;articles:PaddockArticle[]}>{try{const data=JSON.parse(await readFile('data/live/news.json','utf8'));return {...data,articles:data.articles.filter((a:PaddockArticle)=>a.sourceHash===a.reviewedHash&&new URL(a.source.url).hostname==='www.formula1.com'&&Date.parse(a.source.publishedAt)<=Date.now()).sort((a:PaddockArticle,b:PaddockArticle)=>b.source.publishedAt.localeCompare(a.source.publishedAt))};}catch{return {checkedAt:null,status:'unavailable',articles:[]};}}
