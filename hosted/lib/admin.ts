import {env} from 'cloudflare:workers';
import {timingSafeEqual} from 'node:crypto';

export function authorized(request:Request){
  const expected=env.UPDATE_TOKEN;
  if(!expected||expected.length<32)return false;
  const supplied=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
  const a=Buffer.from(expected),b=Buffer.from(supplied);
  return a.length===b.length&&timingSafeEqual(a,b);
}
export async function boundedData(request:Request){
  const reader=request.body?.getReader();if(!reader)throw Error('empty_body');
  let length=0;const chunks=[];
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>2500000){await reader.cancel();throw Error('body_too_large');}chunks.push(value);}
  return JSON.parse(Buffer.concat(chunks).toString());
}
