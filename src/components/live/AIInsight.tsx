'use client';
import {useLivePageData} from './LivePageData';
import {localizedText} from '@/lib/live/locale';
import type {Locale} from '@/lib/domain';
import type {LiveSnapshot} from '@/lib/live/types';
import {AIDate} from './AIDate';

export default function AIInsight({locale}:{snapshot:LiveSnapshot;locale:Locale}){
 const {state,analysis}=useLivePageData().analysis,zh=locale==='zh';
 if(!analysis)return <section className="workers-insight commentary-pending" aria-live="polite"><h2>{zh?'解读待更新':'Commentary pending'}</h2><p>{zh?'当前快照尚无对应的已核验解读。统计结果照常展示。':'No reviewed commentary matches this snapshot yet. Statistical results remain available.'}</p></section>;
 return <section className="workers-insight" id="workers-ai-analysis">
  <div className="eyebrow">{analysis.model==='codex-reviewed'?(zh?'赛季解读':'Season commentary'):(zh?'AI 解读':'AI commentary')}</div>
  <h2>{localizedText(analysis.output.headline[locale],locale)}</h2>
  {analysis.output.observations.map((item,i)=><div className="ai-observation" key={i}><p>{localizedText(item[locale],locale)}</p></div>)}
  <details className="ai-explanation effect-method"><summary>{zh?'说明':'About this analysis'}</summary>
   <p>{state==='historical'?(zh?'历史预测快照。':'Historical forecast snapshot.'):null}{zh?'统计模型尚未校准，假设阵容不变；未纳入天气、赛道适配和升级效果。AI 解读不改变积分或概率。':'The statistical model is uncalibrated and assumes a fixed lineup. Weather, circuit fit and upgrades are excluded. AI commentary does not change points or probabilities.'}</p>
   <p>{zh?'撰写来源':'Authorship'}：<code>{analysis.model}</code></p>
  </details>
  <div className="ai-credit">{analysis.model==='codex-reviewed'?(zh?'Codex 撰写并核对来源':'Written and source-checked by Codex'):analysis.model==='gpt-6-luna'?'Luna':(zh?'历史模型解读':'Historical model')} · <AIDate value={analysis.generatedAt} locale={locale}/></div>
 </section>;
}
