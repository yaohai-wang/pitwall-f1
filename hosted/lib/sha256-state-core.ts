// Static hash-wasm 4.12.0 module; source/license and digest in vendor/hash-wasm.
// D1 checkpoints are versioned and may resume in a different Worker isolate.
const version='c44604aaa9d054401459b0d07f3d6deeb440fa7afdcb0cfd900ef2596d55ce55';
export interface HashState {version:string;raw:number[]}
interface Exports {memory:WebAssembly.Memory;Hash_GetBuffer:()=>number;Hash_Init:(bits:number)=>void;Hash_Update:(length:number)=>void;Hash_Final:()=>void;Hash_GetState:()=>number;STATE_SIZE:WebAssembly.Global}
export function createResumableSha256(module:WebAssembly.Module){
 const e=new WebAssembly.Instance(module,{}).exports as unknown as Exports,buffer=new Uint8Array(e.memory.buffer,e.Hash_GetBuffer(),16384),length=new DataView(e.memory.buffer).getUint32(Number(e.STATE_SIZE.value),true),state=new Uint8Array(e.memory.buffer,e.Hash_GetState(),length);
 const save=():HashState=>({version,raw:Array.from(state)});
 const load=(s:HashState)=>{if(s.version!==version||s.raw.length!==length)throw Error('Incompatible SHA-256 checkpoint');state.set(s.raw);};
 return {
  newHashState(){e.Hash_Init(256);return save();},
  updateHash(s:HashState,input:Uint8Array){load(s);for(let i=0;i<input.length;i+=buffer.length){const chunk=input.subarray(i,i+buffer.length);buffer.set(chunk);e.Hash_Update(chunk.length);}s.raw=Array.from(state);return s;},
  finishHash(s:HashState){load(s);e.Hash_Final();return Array.from(buffer.subarray(0,32),x=>x.toString(16).padStart(2,'0')).join('');},
 };
}
