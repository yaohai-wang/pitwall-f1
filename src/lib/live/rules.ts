import rules from '../../../data/rules/2026.json';
export {rules};
export function pointsForDistance(sprint:boolean,fraction:number,consecutiveGreenLaps:number):number[]{
 if(!Number.isFinite(fraction)||fraction<0||fraction>1||!Number.isFinite(consecutiveGreenLaps)||consecutiveGreenLaps<rules.minimumConsecutiveGreenLaps)return [];
 if(sprint)return fraction>=rules.sprintMinFraction?rules.sprint:[];
 return rules.shortened.find(b=>fraction>=b.minFraction&&(fraction<b.maxFraction||(b.maxFraction===1&&fraction===1)))?.points??[];
}
