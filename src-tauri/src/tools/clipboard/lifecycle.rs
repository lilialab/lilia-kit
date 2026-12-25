//! 剪贴板工具生命周期：冷启动、按设置对齐、热键切换面板。

use tauri::{AppHandle, Manager, Runtime};

use crate::settings::model::ClipboardSettings;
use crate::tools::ToolsState;

use super::{panel, store, watcher, ClipboardHistory};

/// 冷启动：读盘载入历史并启动后台监听线程。
pub fn init<R: Runtime>(app: &AppHandle<R>, max_entries: usize) {
    let history = app.state::<ClipboardHistory>();
    store::init(app, &history, max_entries);
    watcher::spawn(app.clone());
}

/// 按设置对齐剪贴板工具：同步启用位与条数上限；关闭时顺带收起面板（热键由 hotkeys 模块处理）。
pub fn apply_from_settings<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
    settings: &ClipboardSettings,
) -> Result<(), String> {
    state.set_clipboard_enabled(settings.enabled);
    let history = app.state::<ClipboardHistory>();
    history.set_max_entries(settings.max_entries);
    if settings.enabled {
        panel::prewarm(app)?;
    } else {
        panel::hide(app)?;
    }
    Ok(())
}

/// 热键触发：切换面板显隐。
pub fn toggle_panel<R: Runtime>(app: &AppHandle<R>) {
    panel::toggle(app);
}
