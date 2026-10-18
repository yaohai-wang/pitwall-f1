import 'server-only';
import {isIP} from 'node:net';
import {openAIConfigured} from './config';
export const webEnabled=()=>process.env.ASSISTANT_WEB_ENABLED==='true';
export const webConfigured=()=>webEnabled()&&openAIConfigured();
export function publicWebUrl(value:unknown):string|null {
 if(typeof value!=='string'||value.length>2048)return null;
 try {
  const u=new URL(value),host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443')||!host.includes('.')||isIP(host)||host.includes(':')||/(^|\.)(localhost|local|internal|test|invalid|example|onion)$/.test(host))return null;
  if(['example.com','example.net','example.org'].some(d=>host===d||host.endsWith('.'+d)))return null;
  u.hash='';return u.href;
 }catch{return null;}
}

