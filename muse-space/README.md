# 小芷的小池塘 · Muse 空间源码

这是 Muse 空间「小芷的小池塘」（slug: xiao-zhi-de-xiao-chi-tang）的源码快照，
同步到本仓库的独立目录，不影响原项目文件与 `ts/` 引擎目录。

- `client/`：池塘页面（水面 canvas、指令、灾害协作、「你不在的时候」away log、年鉴/万物志/图鉴）
- `server/src/actions.ts`：服务端 actions（评分/成就过滤、指令拦截、每日自动推进与 away log 已读标记）
- `server/src/writeCore.ts` / `server/src/pondWrites.ts`：跨实例原子写核心与各写路径的 plan（版本守卫批次、幂等记录与副作用同批提交、nonce 回读证明成功、冲突重读重试）
- `server/src/autoAdvance.ts`：现实一天=池塘一天的自动推进核心（上海日期幂等、漏跑补推进上限 30 天、待决策暂停）
- `server/src/guards.ts` / `client/src/helps.ts`：盲玩过滤、协作映射与灾害按钮来源（纯逻辑）
- `server/src/pond.ts`：从 `../ts/pond.ts` vendoring 的引擎副本，原样未改
- `drizzle/`：数据库迁移（结构 only）

正式池塘的存档数据、种子与数据库内容不进仓库。引擎与原项目为
瓶中生态 Cedareco © 2026 南山君，PolyForm Noncommercial License 1.0.0，仅限非商业用途。
