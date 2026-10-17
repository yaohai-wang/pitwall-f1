import {teams} from '@/config/team-themes';
import type {Driver, LatestWinner, NewsArticle, SeasonEntry, Upgrade} from './domain';
export {teams};
export const asOf='2026-01-01T12:00:00Z';
export const provenance={sourceId:'demo-fixture-v1',sourceUrl:null,asOf,fetchedAt:asOf,verification:'demo' as const};
const names=[['Alex Morgan','Noah Blake'],['Elias Weber','Theo Laurent'],['Max Keller','Daniel Cruz'],['Luca Moretti','Matteo Rossi'],['Oliver Hart','Lucas Silva'],['Kai Sato','Hugo Martin'],['Leo Bennett','Rafael Costa'],['Finn Walker','Nico Berg'],['Adrian Wolf','Gabriel Lima'],['Jules Dupont','Oscar Reed']];
const numbers=[[4,81],[63,12],[1,30],[16,55],[23,2],[22,6],[14,18],[31,87],[27,5],[10,7]];
export const drivers: Driver[]=teams.flatMap((team,i)=>names[i].map((name,j)=>({id:name.toLowerCase().replaceAll(' ','-'),name,number:numbers[i][j],teamId:team.id,rank:0,points:j===0?Math.ceil(team.points*.56):Math.floor(team.points*.44),wins:j===0?Math.ceil(team.wins*.7):Math.floor(team.wins*.3),podiums:Math.max(0,9-team.rank-j),probability:team.probability*(j===0?.75:.25)}))).sort((a,b)=>b.points-a.points).map((d,i)=>({...d,rank:i+1}));
export const entries:SeasonEntry[]=drivers.map(d=>({driverId:d.id,teamId:d.teamId,season:'DEMO',validFrom:'2025-01-01T00:00:00Z',validTo:null}));
export const latestWinner:LatestWinner={...provenance,raceId:'demo-r12',season:'DEMO',raceName:{zh:'里维埃拉大奖赛',en:'Riviera Grand Prix'},raceDate:'2025-12-28T14:00:00Z',driverId:'luca-moretti',teamId:'ferrari',resultStatus:'demo'};
export const races=[{id:'demo-r12',zh:'R12 · 里维埃拉',en:'R12 · Riviera'},{id:'demo-r11',zh:'R11 · 海岸赛道',en:'R11 · Coast Circuit'}];
export const articles:NewsArticle[]=teams.flatMap((team)=>[
 {...provenance,id:team.id+'-floor-package',teamId:team.id,driverId:drivers.find(d=>d.teamId===team.id)!.id,category:'technical',title:{zh:team.zh+'：从底板边缘开始，寻找下一份速度',en:team.name+': finding the next tenth at the floor edge'},summary:{zh:'一组底板边缘调整，如何在下压力、稳定性与设置窗口之间寻找平衡。',en:'Exploring the balance between downforce, stability and setup flexibility through a floor-edge revision.'},publishedAt:'2025-12-29T10:00:00Z'},
 {...provenance,id:team.id+'-weekend',teamId:team.id,driverId:drivers.filter(d=>d.teamId===team.id)[1].id,category:'performance',title:{zh:team.zh+'演示周末复盘：速度之外，还有什么？',en:team.name+' demo debrief: looking beyond lap time'},summary:{zh:'演示比赛复盘：轮胎状态、赛道条件与策略选择，都可能改变对单圈速度的理解。所有人物、叙事和结果属于固定演示。',en:'A fictional weekend debrief about tyre condition, track evolution and strategy. All drivers, narratives and results belong to the fixed demo fixture.'},publishedAt:'2025-12-28T18:00:00Z'}
]);
export const upgrades:Upgrade[]=teams.flatMap(team=>['floor','front-wing'].map((part,i)=>({
 ...provenance,id:team.id+'-'+part,teamId:team.id,raceId:i?'demo-r11':'demo-r12',packageId:i?'B':'C',part:part as 'floor'|'front-wing',title:{zh:i?'前翼襟翼轮廓调整':'底板边缘几何调整',en:i?'Revised front-wing flap profile':'Reprofiled floor edge'},status:i?'testing' as const:'declared' as const,version:i?'PW-B.1':'PW-C.1',installedDriverIds:drivers.filter(d=>d.teamId===team.id).map(d=>d.id),
 changes:{zh:i?'调整外侧襟翼的轮廓与弦长。':'修改底板外缘的局部轮廓，重新布置边缘导流结构。',en:i?'Revise the outer flap profile and chord.':'Revise the local floor-edge profile and reposition edge-flow structures.'},
 target:{zh:'探索更稳定的气流控制与空气动力平衡。',en:'Explore more consistent flow control and aerodynamic balance.'},
 mechanism:{zh:'局部几何变化可能改变气流分离和涡流结构，影响不同姿态下的载荷分布。实际方向依赖完整流场，不能仅凭示意图确定。',en:'Local geometry may affect flow separation and vortical structures, changing load distribution across attitudes. The direction depends on the full flow field and cannot be established from this illustration.'},
 tradeoff:{zh:'可能改变阻力和设置窗口；缺少对照测试，方向与幅度未知。',en:'Drag and the usable setup window may change. Direction and magnitude are unknown without controlled testing.'},validation:{zh:'尚未验证。不同燃油载荷、轮胎、天气和赛道条件均可能干扰观察；没有可靠圈速增益。',en:'Not validated. Fuel load, tyres, weather and circuit conditions confound observations. No reliable lap-time gain is available.'},impacts:[{dimension:{zh:'空气动力平衡',en:'Aerodynamic balance'},direction:'unknown' as const,evidenceLevel:'low' as const,explanationZh:'缺少对照测试，效果尚待验证。',explanationEn:'Controlled test evidence is not yet available.',sourceIds:['demo-fixture-v1']}],lapTimeGain:null,publishedAt:'2025-12-27T10:00:00Z',analyzedAt:asOf
})));
export const forecast={...provenance,modelVersion:'illustrative-v1',simulationCount:0,seed:null,history:[],delta:null};
export function getTeam(id:string){return teams.find(t=>t.id===id);}
export function getDriver(id:string){return drivers.find(d=>d.id===id);}
export function teamDrivers(id:string){return drivers.filter(d=>entries.some(e=>e.driverId===d.id && e.teamId===id && e.validFrom<=asOf && (!e.validTo||e.validTo>asOf)));}
export function winnerTeam(winner:LatestWinner){return getTeam(winner.teamId);}
