# LiliaKit

简体中文 | [English](docs/i18n/README-en.md)

跨平台桌面工具箱，包含系统监视与剪贴板历史。托盘常驻；基于 Tauri 2，使用系统 WebView，不打包 Chromium。

<!-- 有截图后放到这里，例如：![LiliaKit](docs/screenshot.png) -->

## 功能

- 系统监视浮窗：CPU、内存、合计网速、最高温度；约 2 秒刷新；紧凑长条、置顶、半透明、跳过任务栏、可拖动
- 指标按负荷上色；网速较快时用提示色
- 全局快捷键切换监视器迷你 / 完整模式（默认 `Ctrl+Alt+M`，Mac 为 `⌃⌥M`）；设置里可选预设或关闭
- 剪贴板历史（纯文本，Windows / macOS / Linux，Wayland 依赖合成器）：落盘默认保留最近 200 条（可在设置中调整），与最新一条相同则跳过；跳过密码管理器标记的敏感内容；`Ctrl+Alt+C` 弹出面板，支持搜索、显示记录时间、单条删除与清空；点击条目原地展开显示全文，自行选中后按 `Ctrl+C` 复制（应用不写剪贴板）；`Esc` 或关闭按钮隐藏，窗口位置自动记忆
- 系统托盘：菜单含迷你 / 设置 / 退出；Windows / Linux 左键亦可显隐主窗；关闭主窗进托盘；macOS 不常驻 Dock
- 可选开机启动：登录后静默进托盘
- 外观：跟随系统 / Latte / Mocha（Catppuccin）
- 界面语言：跟随系统 / 中文 / English（非中文系统回落英文）

当前不做：截图等其它工具、自动粘贴、自定义录制热键、账号与同步。

## 安装

从仓库 **Releases** 页下载对应平台安装包：

| 系统 | 推荐文件 |
|------|----------|
| Windows | `*_x64-setup.exe` 或 `*_x64_en-US.msi` |
| macOS（Apple Silicon） | `*_aarch64.dmg` |
| macOS（Intel） | `*_x64.dmg` |
| Linux（Debian / Ubuntu） | `*_amd64.deb` 或 AppImage |
| Linux（Fedora 等） | `*.rpm` |

构建默认**未代码签名**：

- Windows 可能出现 SmartScreen
- macOS 可能被隔离无法打开。可先右键 → 打开；若仍不行，在终端对 `.app` 执行：

```bash
xattr -d com.apple.quarantine /path/to/LiliaKit.app
```

## 使用

- 托盘「设置」打开设置窗；Windows / Linux 亦可左键显隐；关闭设置窗进入托盘，不退出
- `Ctrl+Alt+M`（Mac：`⌃⌥M`）切换监视器迷你 / 完整模式（可在设置中修改或关闭）
- `Ctrl+Alt+C` 打开剪贴板历史面板；搜索过滤，点击条目原地展开全文，自行选中后按 `Ctrl+C`；`Esc` 或点击别处关闭
- 设置：通用（开机启动、语言、外观）、监视器（启用、置顶、模式快捷键）与剪贴板（启用、面板快捷键）；改完底部统一保存
- 变更记录见 [`CHANGELOG.md`](CHANGELOG.md)

## 开发

需要：Node.js、[pnpm](https://pnpm.io)、Rust 工具链，以及本机系统 WebView（Windows WebView2、macOS WKWebView、Linux WebKitGTK）。

```bash
pnpm install
pnpm tauri dev    # 开发（与安装版隔离为 LiliaKit Dev）
pnpm tauri build  # 打安装包
```

其它：

- `pnpm check` — dprint + ESLint
- `pnpm test` — 纯函数单测（tsx）

推送 `v*` tag 后由 [`.github/workflows/release.yml`](.github/workflows/release.yml) 打多平台 Draft Release。

技术栈：Tauri 2 · Angular · TypeScript · Tailwind · Transloco · Catppuccin。仓库约定与分层见 [`AGENTS.md`](AGENTS.md)。

## 许可

[MIT](LICENSE) © Liu Yuchuan
