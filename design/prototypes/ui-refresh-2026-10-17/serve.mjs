import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webm':'video/webm','.ttf':'font/ttf'};
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1'),path=decodeURIComponent(url.pathname);
  let file;
  if(path==='/vendor/gsap.min.js')file=resolve(root,'node_modules/gsap/dist/gsap.min.js');
  else if(path==='/fonts/BarlowCondensed-ExtraBold.ttf')file=resolve(root,'public/fonts/BarlowCondensed-ExtraBold.ttf');
  else if(/^\/media\/[a-zA-Z0-9-]+\.(webm|png)$/.test(path))file=resolve(root,'docs/screenshots/ui-refresh-prototypes',path.slice(7));
  else if(/^\/(index\.html|demo\.html|overview\.js|demo\.js|fluid\.js|styles\.css|data\.json)?$/.test(path))file=resolve(here,path.slice(1)||'index.html');
  else{res.writeHead(404);res.end('Not found');return;}
  const info=await stat(file),range=req.headers.range;
  const headers={'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
  const bytes=await readFile(file);
  if(range&&/^bytes=\d+-\d*$/.test(range)){const [a,b]=range.slice(6).split('-'),start=Number(a),end=Math.min(b?Number(b):info.size-1,info.size-1);if(start>end){res.writeHead(416);res.end();return;}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1});res.end(bytes.subarray(start,end+1));}
  else{res.writeHead(200,{...headers,'Content-Length':info.size});res.end(bytes);}
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1',()=>console.log('Phase-one prototypes: http://127.0.0.1:4173 (local only)'));
