export const art = {season:'DEMO', background:'/art/raceway.webp', parked:'/art/car-side.webp', fallback:'/art/car-fallback.svg', status:'original-illustrative', frameCount:8, groundBaseline:0.82, anchor:[0.5,0.82], source:'Built-in imagegen and original SVG', license:'Generated project asset; no third-party logos', teamSpecific:false} as const;
export function getCarAsset(season: string, teamId: string) { return {src:art.parked, fallback:art.fallback, status:season==='DEMO' && teamId==='ferrari'?'original-demo':'neutral-fallback', labelRequired:true}; }
export const partCoordinates = [
 {id:'front-wing',x:13,y:72},{id:'floor',x:48,y:78},{id:'floor-edge',x:58,y:82},{id:'diffuser',x:78,y:76},{id:'sidepod',x:59,y:56},{id:'rear-wing',x:88,y:36},{id:'suspension',x:27,y:57},{id:'cooling',x:38,y:65},{id:'power-unit',x:71,y:48},{id:'other-part',x:46,y:36}
] as const;
