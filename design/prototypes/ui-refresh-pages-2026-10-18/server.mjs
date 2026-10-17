import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildData} from './build-data.mjs';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..');
await buildData();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webm':'video/webm','.mp4':'video/mp4','.ttf':'font/ttf','.svg':'image/svg+xml','.md':'text/plain; charset=utf-8'};
const mappings=[['/media/',resolve(root,'docs/screenshots/ui-refresh-pages-prototypes')],['/fonts/',resolve(root,'public/fonts')],['/art/',resolve(root,'public/art')]];
createServer(async(req,res)=>{
 try {
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const match=mappings.find(([prefix])=>path.startsWith(prefix));
  const base=match?.[1]??here,relative=match?path.slice(match[0].length):path.slice(1)||'index.html';
  const file=resolve(base,relative);
  if(!file.startsWith(base+'/')||relative.split('/').some(x=>x.startsWith('.'))){res.writeHead(403);return res.end();}
  const info=await stat(file);if(!info.isFile())throw Error('Not a file');
  const buffer=await readFile(file);const mime=types[extname(file)]??'application/octet-stream';
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],buffer.length-1):buffer.length-1;if(start>end){res.writeHead(416);return res.end();}res.writeHead(206,{'Content-Type':mime,'Content-Range':`bytes ${start}-${end}/${buffer.length}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});return res.end(buffer.subarray(start,end+1));}
  res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache','Accept-Ranges':'bytes','Content-Length':buffer.length});res.end(req.method==='HEAD'?undefined:buffer);
 }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
}).listen(Number(process.env.PROTOTYPE_PORT??4186),'127.0.0.1',()=>console.log('Local prototype: http://127.0.0.1:4186/index.html'));
