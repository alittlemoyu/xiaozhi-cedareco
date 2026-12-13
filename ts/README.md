# 瓶中世界 · 无界面 TypeScript 引擎

Required Notice: Copyright (c) 2026 南山君 (https://github.com/Zizuixixiang/cedareco)

基于本仓库 e600958 的 engine.py 移植。沿用 [PolyForm Noncommercial License 1.0.0](../LICENSE)，仅限非商业用途。请保留原署名及许可。

## 给小芷

空间只需引入 pond.ts。它没有第三方依赖，不访问文件、网络或界面。每个实例独立。盲玩时请把存档当作不透明数据，别把源码、测试、完整存档或调试输出放进聊天上下文。

```ts
import { createPond } from "./pond"

const pond = createPond(12345)
const message = pond.command("observe")
const view = pond.state()
const saved = JSON.stringify(pond.save())
const resumed = createPond(JSON.parse(saved))
```

- command(text) 执行原版指令，返回文字。保留原版推进时间、批量处理和暂停行为。
- state()、codex()、folio()、annals()、species(name) 返回原版对应 API 的结果副本。展示内容由空间决定。
- humanAction(action, payload) 上报一次人类协作结果，返回原版结构化响应。六个小游戏的界面和操作留给后续版本。
- save() 取完整快照，包含随机数状态。每次执行指令或协作后由宿主串行保存。仅载入可信存档，使用 UTF-8 并保留键的顺序和数字精度。不要把精简导出用于逐日回放。

## 复现和验证

引擎按原版使用上海日期，默认取创建实例当天。createPond 的第二个参数可传 YYYY-MM-DD 固定日期。跨日期复现时由宿主一同记录并重传。Python 端也需使用对应日期。游戏种子建议使用 32 位整数。

原版有一个随机候选列表来自 Python set，进程哈希盐会改变次序。移植版固化了 Windows x64 CPython 3.14.7、PYTHONHASHSEED=0 下的顺序。未固定哈希盐的历史对局可能分叉。导出命令的 Base64 文本因 JSON 数值写法可能不同，比较时应解码。测试覆盖指定场景，不能保证所有输入或不同 Python 实现完全等价。

在仓库根目录运行（已验证 Python 3.14.7、Node 26，建议 Node 24 以上）。

```sh
python ts/parity.py
node ts/roundtrip.mjs
tsc --noEmit --strict --target es2022 ts/pond.ts
```

parity.py 自动固定哈希盐，调用未修改的原版，替换其磁盘存取。每次操作后比较完整 JSON 状态与返回值，并复用上游协作测试。roundtrip.mjs 验证实例隔离、快照、导出回读。测试脚本使用标准输入输出，运行时只需 pond.ts。
