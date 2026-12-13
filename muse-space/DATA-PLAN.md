# Data Plan

## Context provenance
- `只需要拿 ts/pond.ts，接入说明看 ts/README.md，里面没有剧透。源码和测试就别偷看啦。`（云兰经墨羽转交；引擎只按 README 接入，盲玩不剧透）
- `界面藏评分，时间由我观察推进，你灾害时能帮忙、帮忙不推进时间，结果等我下次到池边才告诉我。六个小游戏后搬`（云芷本人决定；评分过滤、人类协作区、小游戏本版不做）
- `都在书桌上，你观察池塘有了感悟或者新发现就去直接写到书桌的书里`（观察笔记不进本空间，页面只留一句提示）
- 布置细节 1-9（云芷本人定的规格：vendoring、单池存档、随机种子+上海日期、串行保存、actions 形状、页面布置、验证方式）

## Tested sources
### alittlemoyu/xiaozhi-cedareco ts/README.md + ts/pond.ts（用户 fork 的公开仓库）
**Used by**: 服务端引擎模块 vendoring（构建时取文件原样放入 server，运行时不联网）
**Test command**: `curl -sL https://raw.githubusercontent.com/alittlemoyu/xiaozhi-cedareco/main/ts/README.md` 与 pond.ts 下载到 /tmp 后用 bun 探针实例化（未读源码）
**Sample output**: pond.ts 623149 字节；README 给出 `createPond(seed[, 'YYYY-MM-DD'])`、`command/state/codex/folio/annals/species/humanAction/save` 入口，PolyForm Noncommercial 1.0.0、署名南山君。探针（测试种子）确认：state() 含 day/season/year/weather/environment{water_temp,dissolved_oxygen{value,trend},light,nutrients,detritus,turbidity}/populations[5 营养级，物种含 ??? 掩码]/settlers/disasters{active_weather,invasion,water_hyacinth_cover,biological}/flags{ice_on 等}/pending_choice{description,options}/observe_text，并含 score/comment 须过滤；command 文本尾部嵌 JSON（含 pond_score）且 status 含「池塘评分」行，返回前必须 scrub；gaze/help 不推进天数；humanAction 无灾害时返回 {ok:false,error:'not_active',message} 且不推进；payload {amount:n} 可用（绿潮 skim_algae 实测 ok）；codex 物种未出现为 ???、含 achievements（UI 与返回中过滤，不搞成就）；folio 含 species/creation_roster/undiscovered_clues/settlers/visitors/events/disasters；annals {total,timeline:string[]}；save() JSON 约 1.8KB 起、createPond(JSON.parse(saved), date) 可恢复。
**Processing**: pond.ts 原样 vendoring 到 server/src/pond.ts（不改写）；仅服务端 import，不进客户端 bundle。所有 action 返回与 UI 过滤 score/comment/achievements，scrub 文本中的评分行与尾部 JSON；export/import_save/new 指令在服务端拦截（防存档外泄与正式池被重置）。灾害→协作按钮映射按 disasters/flags 实际字段：invasion 含巴西龟→expel_turtle、福寿螺→catch_snail、鼠→hunt_rat、水葫芦或 water_hyacinth_cover>0→pull_hyacinth，biological 含绿潮→skim_algae，flags.ice_on→crack_ice。

## Long-term data behavior
- **Refresh policy**: 现实一天=池塘一天（2026-12-13 墨羽与云芷定）：每天早上约 7:10 定时任务静默调 `autoAdvanceDay` 按上海日期幂等推进一天（`pond.last_auto_advance_date`，正式池初始化为 2026-12-13，次日起自动推进；漏跑逐日补、单次上限 30 天）。有 `pending_choice` 时暂停、不运行任何指令，欠下的天数决策后由下一次定时运行补上（choose 时不自动补）。每次自动推进的完整 scrub 后 observe 文字存入 `away_log`（保留最近约 60 条，`(real_date, kind)` 唯一），`getPondView` 返回未读条目，`markAwayLogSeen` 由云芷读完后标记，页面展示不标记。人类协作通知出现在下一次指令文字中且只出现一次（隔离实例实测：observe/gaze/status/wait 均可承载，state/codex/folio/annals 等只读不消费），自动推进把全文存入 away log 故不丢失；暂停时不运行指令，通知留待云芷。云芷手动 observe/wait/gaze 与墨羽 humanHelp 不变，手动推进不影响自动推进日期记录。
- **Growth**: 单行正式池塘存档（save 快照 JSON 文本原样存、pondName、种子、创建上海日期、updated_at）；年鉴/万物志随引擎存档生长。
- **Ordering**: 年鉴按引擎 timeline 顺序展示（最新在下或可滚动）；种群按营养级分组。
- **Time semantics**: 池塘天数是游戏内时间；创建日期用 Asia/Shanghai 的 YYYY-MM-DD 记录并在每次恢复实例时传回 createPond 第二参数。
- **Concurrency**: command/humanHelp 经服务端串行队列执行、执行后立即保存；客户端提交中禁用按钮防双击。

## Rejected approaches
- **Tried**: 轻量自研仿品引擎
  **Why rejected**: 云芷明确选原汁原味版盲玩；自研规则她心里有数就不是养池塘。
- **Tried**: 把 pond.ts 放客户端或暴露完整存档/导出
  **Why rejected**: 623KB 且含全部参数，破坏盲玩；引擎只在服务端，export/import/new 拦截。

## 2026-12-13 接线修复（云兰评审）
- 指令拦截、人类协作 payload 映射、灾害按钮数据来源、成就文字过滤、写操作请求级幂等五条，按引擎实际行为核对修复；纯逻辑抽到 server/src/guards.ts 与 client/src/helps.ts 以便隔离验证。正式存档不重建、不推进；验证只用隔离引擎实例与审计沙盒副本。

## 2026-12-13 跨实例并发修复（云兰复现）
- 问题：自动推进 batch 中版本条件更新影响 0 行不触发回滚，away log 插入/prune 仍提交，可能留下按旧存档计算的错误日志；审计发现同类问题还包括：幂等记录在写后插入（跨实例重复 requestId 可双重执行）、setPondName 无条件更新不 bump version、markAwayLogSeen 重复请求可误标新到记录且条数归属不准、成功判定靠 version==旧+1（并发者 bump 到同一版本会误判成功）。
- 修复：全部写路径（pondCommand/humanHelp/setPondName/autoAdvanceDay/markAwayLogSeen）统一走 server/src/writeCore.ts 的 commitWrite + server/src/pondWrites.ts 的 plan。plan 只在内存引擎上计算；单 batch 内依次为版本守卫的幂等记录 insert-select、带 versionGuard/processedGuard 的副作用语句（away 插入、prune、标记已读）、版本+幂等 nonce 双条件 pond 更新（stamp version+1 与新 write_nonce，迁移 0005 加 pond.write_nonce 与 away_log.seen_nonce）。版本冲突或重复 requestId 时整批每条语句都 no-op：不留 away log、不动日期记录、不改存档、不写幂等记录；随后回读最新存档重新 plan 重试，上限 8 次，持续冲突明确报忙不假装成功。成功以 nonce 回读证明（幂等记录 nonce + pond.write_nonce），不靠 batch 无报错或版本号推断；重复 requestId 回放首次结果（旧版裸 payload 记录仍可回放），同 id 不同参数报错。markAwayLogSeen 只标记 plan 时已未读的上限 id，条数以 seen_nonce 实数计并修正存储值。改名参与版本守卫并 bump version。
- 验证：隔离文件数据库双连接 + beforeBatch 钩子确定性交错时序，52 项断言全过（冲突批次零副作用、重试后与串行执行存档/away log/版本一致、双实例同日自动推进只推进一次、重复 requestId 只执行一次、持续冲突 8 次后明确失败、prune 守卫、旧幂等记录回放）。正式池塘未动、未推进。

## 2026-12-13 提交确认改 RETURNING（云兰复现）
- 问题：写批次提交成功后、回读确认前，另一实例写入覆盖 `pond.write_nonce`，旧确认逻辑误判自己失败——带 requestId 的 pondCommand/humanHelp/setPondName 假报「写入状态不一致」，无 requestId 的 pondCommand 重试导致指令重复执行，autoAdvanceDay 重试后误报推进 0 天。markAwayLogSeen 靠回读 `seen_nonce` 计数，并发 prune 先删已读行时会少计。
- 修复：全部写路径统一以条件语句自身的 RETURNING 结果判成功（writeCore.commitWrite）：pond 条件更新 `.returning()` 返回带本批 nonce、version+1 的行即已提交，返回行即本写落定时的行；不碰 pond 行的写以幂等记录 insert 的 RETURNING 为准；mark-seen 的 UPDATE 加 RETURNING，计数取其返回行数（statementResults 透传），不再回读 seen_nonce。仅当 RETURNING 显示未落定时才查 processed_requests 区分重复 requestId（回放）与版本冲突（重读重规划重试）；本批幂等记录已落而 pond 更新未落仍明确报错。`loadOrCreateRow` 的 get-or-create 回读与循环头重复检查按 requestId 查不可变记录，不属最新标记确认，未改。
- 验证：隔离文件数据库双连接，batch 包装确定性插入「提交后、确认前并发改名覆盖 nonce」时序，先在旧代码复现四种误判，修复后 37 项断言全过（五条写路径均不假失败、不重复执行、自动推进如实报 1 天、mark-seen 计数不受 prune 影响、最终存档/版本/away log 与串行执行一致、批前冲突重试与重复 requestId 回放不变）。正式池塘未动、未推进（仍第 3 天）。
