# LiliaKit Agent 指南

跨平台桌面工具箱（Tauri 2 + Rust + Angular），包含系统监视与剪贴板历史。桌面应用，不为浏览器单独降级。产品范围以 [README.md](README.md) 为准；要超出 README「当前不做」时，先跟用户确认。

托盘常驻；关闭主窗进托盘，不退出。监视浮窗与设置窗分离。外观为跟随系统 / Catppuccin Latte / Mocha。

## 目录与入口

文件不存在时按此路径新增，不要另起一套目录。空目录不预先创建。先 Grep / Glob 定位，再定点 Read。

| 用途 | 路径 |
|------|------|
| 路由 / 功能域 | `src/app/features/`（`*.page` + 域内模块） |
| 主窗 / 设置 | `src/app/features/main/`（`main.page` + `AppSettingsStore`；表单在 `components/`） |
| 监视浮窗 | `src/app/features/monitor/`（`monitor.page`；指标 UI 在 `components/`） |
| 剪贴板面板 | `src/app/features/clipboard/`（`clipboard.page`；条目 UI 在 `components/`） |
| 可复用 UI | `src/app/shared/`；域内 `components/` |
| 主题色 | `src/theme/`（Catppuccin；跟随系统 / Latte / Mocha） |
| 桌面 IO 封装 | `src/app/lib/tauri/`（唯一裸 `invoke` 出口）→ 实现再进 `src-tauri/src/` |
| 共享类型 | `src/app/types/` |
| 纯函数 | `src/app/utils/`（无 I/O，不依赖 Tauri / DOM） |
| 单测 | `tests/` 镜像 `src/app/`；**不**在 `src/` 内 co-locate |
| 产品范围 | `README.md` |
| 需求未清 | `requirements-audit` skill（先讨论；定稿可落 `.scratch/requirements/`） |
| 窗口 / 标识 | `src-tauri/tauri.conf.json`、`src-tauri/tauri.dev.conf.json` |
| 发布 | `.github/workflows/release.yml`、`CHANGELOG.md` |

- **耗时工作优先放 Rust**（阻塞池 / async command + 前端 loading）：不卡 WebView 主线程。轻量、强交互仍留前端。

## 分层

| 层级 | 职责 | 禁止 |
|------|------|------|
| 共用 UI | 纯展示 | `invoke`、调 `lib/tauri` |
| Store | **状态**（如设置草稿 / 已保存）；少碰 IO 编排细节 | 裸 `invoke`；把整段写盘流程堆进无关 UI |
| 页面 / 域逻辑 | 编排；IO 只经 `lib/tauri` | 裸 `invoke` |
| `lib/tauri/` | invoke 封装 | 业务分支、渲染 |
| Rust 命令 | 文件 IO、指标、窗口 / 托盘、耗时计算；可加 loading | 碰 UI |

Store = 是什么；页面 / 服务 = 做什么。`AppSettingsStore` 由 `MainPage` `providers` 提供（非 root）。

## 改完验收

每轮改完业务代码（含样式 / i18n / Rust 命令等），收工前必须：`pnpm check`（dprint + ESLint；失败则修好再结束）→ 若动了纯函数或其测试：同步更新 `tests/` 对应用例并跑对应 `pnpm test …`。依赖系统 WebView 或真实文件系统的路径不强制 E2E。纯问答、只改文档且无代码变动时可不跑。

- `pnpm tauri` 走 `scripts/tauri.mjs`：`dev` 时合并 `tauri.dev.conf.json`，与安装版隔离 identifier / 应用数据
- dprint 插件用 `node_modules` 里的 wasm（见 `dprint.json`）；Windows 上不要改回 `npm:@dprint/...`（路径里的 `:` 会解析失败）
- **禁止用 Shell 手工写业务源码**；改文件用编辑工具（全局规则已约束；允许脚手架/格式化/`git` 等正式工具写盘）

## 代码风格

- 格式：[`dprint.json`](dprint.json)。冲突时可读性优先。
- **可读性优先于防御性**：难读比偶发错误更糟。不为「万一」加多余分支、mirror state、空 `try/catch` / 空 `.catch`、双重解析、重复校验；边界校验放在真正边界（Tauri 命令、外部路径），内层信任上游。用户要感知的失败写 UI `error`，关键路径失败直接暴露（fail loud）。
- 用户对风格 / 实现提出异议时：优先对照社区主流与共识强弱，再说明本仓约定；本仓与社区冲突时先讲清差异，再让用户决定。

细则（lint / dprint 已覆盖的不重复）：

- **文件名 kebab-case**；组件配套 `.ts` / `.html`（及可选 `.css`）同 stem；`tests/` 镜像路径同步
- 跨目录 import 用 `@/`；同目录 / 子路径可用 `./`
- Store：类型 `<Domain>Store`；inject 字段同名小驼峰（`appSettings` 等），勿裸 `store`
- 可选字段扁平：`key: value | undefined`；勿 `...(cond ? { key } : {})`
- 默认值用 `??`；布尔组合或空串也要 fallback 时用 `||`
- `src/app/lib/tauri/`、纯工具函数的 export 补简短中文 JSDoc
- 列表：`map` / `filter` / `reduce` / `flatMap`；顺序副作用或 `await` → `for...of`；禁用 `for...in`、破坏性 `sort` / `reverse` / `splice`（用 `toSorted` 等 / `.at()`）
- **拆分与分段 banner**：有独立职责/复用/嵌套过深 → 抽模块；只出现一次且拆了更难读、或「将来可能复用」的提前拆 → 不拆。仍合在一处且偏长（约 ≥100～150 行或多段逻辑）→ 加 banner；短文件、单线薄封装不加：

```
/* -------------------------------------------------------------------------- */
/* Section name                                                               */
/* -------------------------------------------------------------------------- */
```
