# 资料维护

权威源沿用 `data/live/snapshot.json` 与 `data/live/news.json`，不创建第二套事实库。

```sh
pnpm data:sync       # 现有真实来源同步；会按原流程尝试后台 AI，受共享预算限制
pnpm news:sync       # 收集新闻候选，不能直接当作已审核资料
pnpm news:validate   # 校验已核验新闻
pnpm assistant:test  # 页面/范围/校验/调用预算单元回归，无真实网络生成
```

新闻发布仍按 `docs/PADDOCK_NEWS.md`：核对原文，保留 sourceHash、reviewedHash、reviewedAt。只有哈希匹配、来源域名正确、发布日期有效的现有公开文章可进入检索。下架时从权威 articles 删除，或撤销 reviewedHash；新请求即时排除。不要通过直接修改签名票据、客户端 scope 或生成缓存发布资料。

索引为每次请求从权威文件重建的有界关键词候选，没有向量、embedding 版本或持久索引；因此没有隐藏的重索引队列或外部 embedding 成本。源字段变化会改变上下文哈希，旧页面必须刷新。主题边界是本站当前赛季的真实结构化资料及已审核新闻，未导入通用百科和未审稿文本。

新增注册页面须先确保 resolver 与页面实际显示内容及筛选完全一致，补充中英文、授权范围、撤销/版本变更测试，再启用入口。升级数据每日维护仍遵守 `docs/UPGRADE_MONITOR.md`，本任务没有把升级声明转换成未经验证的数值收益。
