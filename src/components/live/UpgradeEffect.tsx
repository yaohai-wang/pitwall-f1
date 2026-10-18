import {localizedText} from '@/lib/live/locale';
import type {Locale} from '@/lib/domain';
import {AIDate} from './AIDate';
import type {UpgradeAnalysisRecord} from '@/lib/live/upgrade-analysis';
const fields=[
 ['mechanism','为什么可能有效','Why it might work'],
 ['effect','开起来有什么不同','What the driver might feel'],
 ['conditions','什么情况下更有用','When it could help'],
 ['tradeoff','可能的代价','Possible trade-off'],
 ['verification','之后看什么来验证','What would test this'],
] as const;
export default function UpgradeEffect({record,state,locale}:{record?:UpgradeAnalysisRecord;state:string;locale:Locale}){
 void state;const zh=locale==='zh';
 if(!record)return <p className="upgrade-ai-pending">{zh?'解读待更新':'Commentary pending'}</p>;
 const renderFields=(keys:readonly string[])=>fields.filter(([key])=>keys.includes(key)).map(([key,cn,en])=><div key={key}><dt>{zh?cn:en}</dt><dd>{localizedText(record.output[key][locale],locale)}</dd></div>);
 return <section className="upgrade-effect"><div className="effect-heading"><h4>{zh?'升级效果预测':'Upgrade effect forecast'}</h4><small>{zh?'AI 推测 · 未实测':'AI inference · Not measured'}</small></div><p className="effect-summary">{localizedText(record.output.summary[locale],locale)}</p>
  <dl>{renderFields(['effect','tradeoff'])}</dl>
  <details className="effect-method effect-more"><summary>{zh?'更多':'More'}</summary><dl>{renderFields(['mechanism','conditions','verification'])}</dl>
   <p>{zh?'基于本条国际汽联申报的改动和目的推演；并非赛道测试或空气动力学仿真，不直接改变冠军概率。具体圈速收益尚无可靠量化数据。':'Inferred from this FIA submission’s change and purpose. This is not a track test or aerodynamic simulation and does not alter title probabilities. Reliable lap-time gains are not available.'}</p>
   <p>{zh?'撰写来源':'Authorship'}：<code>{record.model}</code>{record.review?.reviewer&&<> · {zh?'复核':'Reviewed by'}：<code>{record.review.reviewer}</code></>}</p>
  </details>
  <div className="ai-credit">{record.model==='codex-reviewed'?(zh?'Codex 撰写并核对来源':'Written and source-checked by Codex'):record.model==='gpt-6-luna'?'Luna':(zh?'历史模型解读':'Historical model')} · <AIDate value={record.generatedAt} locale={locale}/></div>
 </section>;
}
