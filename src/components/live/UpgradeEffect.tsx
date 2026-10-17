import {displayTime,localizedText} from '@/lib/live/locale';
import type {Locale} from '@/lib/domain';
import type {UpgradeAnalysisRecord} from '@/lib/live/upgrade-analysis';
const fields=[
 ['mechanism','为什么可能有效','Why it might work'],
 ['effect','开起来有什么不同','What the driver might feel'],
 ['conditions','什么情况下更有用','When it could help'],
 ['tradeoff','可能的代价','Possible trade-off'],
 ['verification','之后看什么来验证','What would test this'],
] as const;
export default function UpgradeEffect({record,state,locale}:{record?:UpgradeAnalysisRecord;state:string;locale:Locale}){
 const zh=locale==='zh';
 if(!record)return <section className="upgrade-effect is-pending"><div className="effect-heading"><span>{zh?'智能解读':'AI'}</span><h4>{zh?'升级效果预测':'Upgrade effect forecast'}</h4></div><p>{state==='daily_limit'||state==='quota_or_capacity'?(zh?'本次免费调用额度暂不可用，分析将在后续检查时补充。':'Free-call allowance is currently unavailable; analysis will be retried during a later check.'):(zh?'这项改动的人工智能分析待生成，官方改动说明仍可查看。':'AI analysis for this change is pending; the official change description remains available.')}</p></section>;
 return <section className="upgrade-effect"><div className="effect-heading"><span>{zh?'智能解读':'AI'}</span><h4>{zh?'升级效果预测':'Upgrade effect forecast'}</h4><small>{zh?'机理推测 · 未实测':'Inference · Not measured'}</small></div><p className="effect-summary">{localizedText(record.output.summary[locale],locale)}</p><dl>{fields.map(([key,cn,en])=><div key={key}><dt>{zh?cn:en}</dt><dd>{localizedText(record.output[key][locale],locale)}</dd></div>)}</dl><details className="effect-method"><summary>{zh?'分析依据与时间':'Basis & analysis time'}</summary><p>{zh?'基于本条国际汽联申报的改动和目的推演；并非赛道测试或空气动力学仿真，不直接改变冠军概率。具体圈速收益尚无可靠量化数据。':'Inferred from this FIA submission’s change and purpose. This is not a track test or aerodynamic simulation and does not alter title probabilities. Reliable lap-time gains are not available.'}</p><p>{zh?`${record.model==='gpt-6-luna'?'Luna':'历史云端模型'} · 人工智能复核`:`${record.model} · AI review: ${record.review?.reviewer}`}<br/>{displayTime(record.generatedAt,locale)}</p></details></section>;
}
