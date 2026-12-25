# LiliaKit

[简体中文](../../README.md) | English

Cross-platform desktop toolkit with a system monitor and clipboard history. Lives in the tray. Built with Tauri 2 and the system WebView — no bundled Chromium.

<!-- Add a screenshot later, e.g. ![LiliaKit](../screenshot.png) -->

## Features

- System monitor overlay: CPU, memory, aggregate network speed, peak temperature; ~2s refresh; compact bar, always-on-top, translucent, skip taskbar, draggable
- Load-based coloring; faster network speeds get an accent hint
- Global hotkey to toggle the monitor between mini and full mode (default `Ctrl+Alt+M`, Mac `⌃⌥M`); presets or off in Settings
- Clipboard history (plain text; Windows / macOS / Linux, Wayland depends on the compositor): keeps the latest 200 entries on disk by default (configurable in settings), skips content identical to the latest entry, and skips sensitive content marked by password managers; `Ctrl+Alt+C` opens the panel with search, timestamps, single delete, and clear all; click an entry to expand the full text in place, select what you need, then press `Ctrl+C` yourself (the app never writes the clipboard); `Esc` or the close button hides it, and the window remembers its position
- System tray: menu has Mini / Settings / Quit; Windows / Linux also toggle the main window on left-click; closing the main window hides to tray; no Dock icon on macOS
- Optional launch at login: start silently in the tray
- Appearance: system / Latte / Mocha (Catppuccin)
- UI language: system / Chinese / English (non-Chinese OS falls back to English)

Out of scope for now: screenshot and other tools, auto-paste, free-form hotkey recording, accounts and sync.

## Install

Download the build for your platform from the repository **Releases** page:

| Platform | Recommended asset |
|----------|-------------------|
| Windows | `*_x64-setup.exe` or `*_x64_en-US.msi` |
| macOS (Apple Silicon) | `*_aarch64.dmg` |
| macOS (Intel) | `*_x64.dmg` |
| Linux (Debian / Ubuntu) | `*_amd64.deb` or AppImage |
| Linux (Fedora, etc.) | `*.rpm` |

Builds are **unsigned** by default:

- Windows may show SmartScreen
- macOS may quarantine the app. Try right-click → Open first; if it still won’t open, clear quarantine in Terminal:

```bash
xattr -d com.apple.quarantine /path/to/LiliaKit.app
```

## Usage

- Tray “Settings” opens the settings window; Windows / Linux can also toggle it with a left-click; closing Settings hides to tray (does not quit)
- `Ctrl+Alt+M` (Mac: `⌃⌥M`) toggles the monitor between mini and full mode (change or disable in Settings)
- `Ctrl+Alt+C` opens the clipboard history panel; search to filter, click an entry to expand the full text in place, select what you need, then press `Ctrl+C` yourself; `Esc` or clicking elsewhere closes it
- Settings: General (launch at login, language, appearance), Monitor (enable, pin, mode hotkey), and Clipboard (enable, panel hotkey); save from the footer
- See [`CHANGELOG.md`](../../CHANGELOG.md) for release notes

## Development

Requires Node.js, [pnpm](https://pnpm.io), a Rust toolchain, and the platform WebView (WebView2 / WKWebView / WebKitGTK).

```bash
pnpm install
pnpm tauri dev    # development (isolated as LiliaKit Dev from the installed app)
pnpm tauri build  # produce installers
```

Also:

- `pnpm check` — dprint + ESLint
- `pnpm test` — pure-function tests (tsx)

Pushing a `v*` tag runs [`.github/workflows/release.yml`](../../.github/workflows/release.yml) to draft multi-platform releases.

Stack: Tauri 2 · Angular · TypeScript · Tailwind · Transloco · Catppuccin. Project conventions live in [`AGENTS.md`](../../AGENTS.md) (Chinese).

## License

[MIT](../../LICENSE) © Liu Yuchuan
