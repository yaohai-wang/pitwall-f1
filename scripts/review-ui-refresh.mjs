// Local review media only. Never serves project configuration or data files.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve('docs/screenshots/ui-refresh-integrated');
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const name=path==='/'?'index.html':path.slice(1);
 if(!/^(index\.html|[a-z0-9-]+\.(png|webm))$/.test(name)){res.writeHead(404);res.end();return;}
 try{const bytes=await readFile(resolve(root,name)),types={'.html':'text/html; charset=utf-8','.webm':'video/webm','.png':'image/png'};const headers={'Content-Type':types[extname(name)],'Cache-Control':'no-cache','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};const range=req.headers.range;
 if(range&&/^bytes=\d+-\d*$/.test(range)){const [a,b]=range.slice(6).split('-'),start=Number(a),end=Math.min(b?Number(b):bytes.length-1,bytes.length-1);if(start>end){res.writeHead(416);res.end();return;}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${bytes.length}`,'Content-Length':end-start+1});res.end(bytes.subarray(start,end+1));}
 else{res.writeHead(200,{...headers,'Content-Length':bytes.length});res.end(bytes);}
 }catch{res.writeHead(404);res.end();}
}).listen(4174,'127.0.0.1',()=>console.log('Integrated UI review: http://127.0.0.1:4174 (local only)'));
