// Local acceptance media only; never expose project configuration or data.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve('docs/screenshots/ai-ui-simplify-2026-10-17');
createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 const name=pathname==='/'?'index.html':pathname.slice(1);
 if(!/^(index\.html|(?:before|after)\/(?:zh|en)-(?:390|1440)-[a-z-]+\.png)$/.test(name)){res.writeHead(404);res.end();return;}
 try{
  const bytes=await readFile(resolve(root,name));
  res.writeHead(200,{'Content-Type':extname(name)==='.png'?'image/png':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
}).listen(4175,'127.0.0.1',()=>console.log('AI UI comparison: http://127.0.0.1:4175 (local only)'));
