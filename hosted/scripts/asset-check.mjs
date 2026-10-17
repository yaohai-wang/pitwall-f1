import assert from 'node:assert/strict';

export function observeAssets(page,failures){
  const isAsset=request=>['stylesheet','script','font','image'].includes(request.resourceType());
  page.on('response',response=>{
    const request=response.request();if(!isAsset(request))return;
    const type=response.headers()['content-type']??'';
    if(response.status()>=400)failures.push({url:response.url(),status:response.status()});
    else if(request.resourceType()==='stylesheet'&&!type.includes('text/css')||request.resourceType()==='script'&&!/javascript|ecmascript/.test(type))failures.push({url:response.url(),contentType:type});
  });
  page.on('requestfailed',request=>{
    if(isAsset(request)&&request.failure()?.errorText!=='net::ERR_ABORTED')failures.push({url:request.url(),error:request.failure()?.errorText});
  });
}

export async function assertStyled(page){
  const state=await page.evaluate(()=>({
    loaded:[...document.styleSheets].filter(s=>{try{return s.cssRules.length>0;}catch{return false;}}).length,
    background:getComputedStyle(document.body).backgroundColor,
    overflow:document.documentElement.scrollWidth>innerWidth+1,
  }));
  assert(state.loaded>0,'No stylesheet has loaded; HTTP 200 HTML alone is not a usable page');
  assert(!['rgba(0, 0, 0, 0)','rgb(255, 255, 255)'].includes(state.background),'Original dark theme is missing');
  assert(!state.overflow,'Page overflows the viewport');
}
