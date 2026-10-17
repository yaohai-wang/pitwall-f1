import net from 'node:net';

export async function assertPreviewStopped(port=8787){
  const active=await new Promise((resolve,reject)=>{
    const socket=net.createConnection({host:'127.0.0.1',port});
    socket.once('connect',()=>{socket.destroy();resolve(true);});
    socket.once('error',error=>{if(error.code==='ECONNREFUSED')resolve(false);else reject(error);});
    socket.setTimeout(1500,()=>{socket.destroy();reject(Error('Cannot establish whether the preview is stopped.'));});
  });
  if(active)throw Error(`Preview port ${port} is running. Stop the preview before building, then restart it after a successful build and run preview:check. Building over active assets causes CSS/JS 404s.`);
}
