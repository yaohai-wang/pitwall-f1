export const art = {season:'DEMO', background:'/art/raceway.webp', parked:'/art/car-side.webp', fallback:'/art/car-fallback.svg', status:'original-illustrative', frameCount:8, groundBaseline:0.82, anchor:[0.5,0.82], source:'Built-in imagegen and original SVG', license:'Generated project asset; no third-party logos', teamSpecific:false} as const;
export function getCarAsset(season: string, teamId: string) { return {src:art.parked, fallback:art.fallback, status:season==='DEMO' && teamId==='ferrari'?'original-demo':'neutral-fallback', labelRequired:true}; }
export const partCoordinates = [
 {id:'front-wing',x:13,y:72},{id:'floor',x:48,y:78},{id:'floor-edge',x:58,y:82},{id:'diffuser',x:78,y:76},{id:'sidepod',x:59,y:56},{id:'rear-wing',x:88,y:36},{id:'suspension',x:27,y:57},{id:'cooling',x:38,y:65},{id:'power-unit',x:71,y:48},{id:'other-part',x:46,y:36}
] as const;

export interface IntroArt {parked:string;frames:string[];pending:boolean;fallback:string}
export function getIntroArt(season:string|number,teamId?:string):IntroArt {
 if(String(season)==='2026'&&teamId==='red-bull'){const base='/art/cars/2026/red-bull';return {parked:`${base}/parked-side.svg`,frames:Array.from({length:10},(_,i)=>`${base}/frame-${i}.svg`),pending:false,fallback:'/art/car-fallback.svg'};}return {parked:'/art/car-fallback.svg',frames:[],pending:true,fallback:'/art/car-fallback.svg'};
}
export const demoIntroArt:IntroArt={parked:art.parked,frames:Array.from({length:8},(_,i)=>`/art/frames/frame-${i}.webp`),pending:false,fallback:art.fallback};

// Alpha bounds measured at alpha > 40; align every DEMO frame to a 1086×500 canvas.
export const demoFrameBounds=[[150,23,617,256],[76,36,718,256],[28,0,716,256],[20,0,732,256],[27,0,768,256],[0,0,745,254],[26,0,768,214],[0,38,733,213]] as const;
export function demoFrameRegistration(frame:number){const [x0,,x1,y1]=demoFrameBounds[Math.min(frame,7)];const scale=800/(x1-x0);return {width:768*scale,height:256*scale,left:543-(x0+x1)/2*scale,top:410-y1*scale};}
