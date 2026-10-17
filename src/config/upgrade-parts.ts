import type {UpgradeLocation,UpgradePart} from '@/lib/live/upgrade-types';
export const upgradeParts:{id:UpgradePart;zh:string;en:string}[]=[
 {id:'frontWing',zh:'前翼',en:'Front wing'},{id:'floor',zh:'底板',en:'Floor'},
 {id:'sidepod',zh:'侧箱',en:'Sidepod'},{id:'rearWing',zh:'尾翼',en:'Rear wing'},
 {id:'suspension',zh:'悬挂',en:'Suspension'},{id:'cooling',zh:'制动与冷却',en:'Brakes & cooling'},
 {id:'bodywork',zh:'车身附件',en:'Bodywork'},
];
export const locationNames:Record<UpgradeLocation,{zh:string;en:string}>={
 ...Object.fromEntries(upgradeParts.map(p=>[p.id,{zh:p.zh,en:p.en}])) as Record<UpgradePart,{zh:string;en:string}>,
 frontWingEndplate:{zh:'前翼端板',en:'Wing endplate'},frontBrake:{zh:'前制动风道',en:'Front brake duct'},
 rearBrake:{zh:'后轮制动区域',en:'Rear brake area'},halo:{zh:'座舱防护架翼片',en:'Halo winglet'},
 nose:{zh:'鼻锥',en:'Nose'},mirror:{zh:'后视镜支架',en:'Mirror stay'},
 diffuser:{zh:'扩散器',en:'Diffuser'},rearImpact:{zh:'尾部防撞结构',en:'Rear impact structure'},
};
