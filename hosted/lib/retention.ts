import {database} from './storage';
// A separate Queue invocation per SQL statement. Never deletes budgets or the
// live version. Recent/in-flight blobs retain a seven-day grace period.
export async function cleanupStep(index:number){
 const statements=[
  `DELETE FROM publications WHERE version NOT IN (SELECT version FROM publications ORDER BY created_at DESC LIMIT 20) AND version NOT IN (SELECT version FROM live_pointer)`,
  `DELETE FROM pipeline_tasks WHERE created_at<datetime('now','-7 days') AND state IN ('done','failed')`,
  `DELETE FROM pipeline_artifacts WHERE run_id NOT IN (SELECT run_id FROM pipeline_tasks)`,
  `DELETE FROM data_blobs WHERE created_at<datetime('now','-7 days') AND hash NOT IN (SELECT j.value FROM publications p,json_each(p.manifest) j) AND hash NOT IN (SELECT json_extract(body,'$') FROM pipeline_artifacts WHERE key LIKE 'blob:%')`,
  `DELETE FROM pipeline_daily WHERE day<date('now','-8 days')`,
  `DELETE FROM backtest_cache WHERE hash NOT IN (SELECT hash FROM backtest_cache ORDER BY created_at DESC LIMIT 128)`
 ];
 if(!statements[index])throw Error('invalid_cleanup_stage');await database().prepare(statements[index]).run();return index+1<statements.length;
}
