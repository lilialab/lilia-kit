//! 监视器浮窗：开/关、显示时机、销毁回写。
//!
//! 建窗先隐藏；前端量完内容尺寸后再 invoke 显示，避免先闪占位窗。

use std::time::Duration;

use tauri::{AppHandle, LogicalSize, Manager, Runtime, WebviewUrl, WebviewWindowBuilder};

use crate::session;
use crate::settings;
use crate::settings::model::MonitorSettings;
use crate::shell::{tray, window_chrome, window_labels};
use crate::tools::ToolsState;

/// 隐藏建窗占位尺寸；仅保证 WebView 有非零初始尺寸，显示前由前端实测 `.monitor-shell` 覆盖。
const PLACEHOLDER_SIZE: (f64, f64) = (1.0, 1.0);

/// 按已保存的监视器设置对齐运行态（启用 / 置顶）。
pub fn apply_from_settings<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
    monitor: &MonitorSettings,
) -> Result<(), String> {
    if monitor.enabled != state.monitor_enabled() {
        set_enabled(app, state, monitor.enabled)?;
    }

    if let Some(window) = app.get_webview_window(window_labels::MONITOR) {
        window
            .set_always_on_top(monitor.pinned)
            .map_err(|err| err.to_string())?;
    }

    Ok(())
}

/// 按启用状态装载或卸载浮窗（持有 lifecycle 锁）。
pub fn set_enabled<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
    enabled: bool,
) -> Result<(), String> {
    let _guard = state
        .monitor_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;

    state.set_monitor_enabled(enabled);

    let result = if enabled {
        // 建窗先隐藏；前端量完尺寸后再请求显示
        open(app).map_err(|err| err.to_string())
    } else {
        destroy(app)
    };

    if result.is_err() {
        state.set_monitor_enabled(!enabled);
    }
    result
}

/// 前端量完内容尺寸后请求显示监视窗。
pub(crate) fn show_window<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
) -> Result<(), String> {
    if !state.monitor_enabled() {
        return Ok(());
    }

    let _guard = state
        .monitor_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;

    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return Ok(());
    };
    let _ = window.unminimize();
    window.show().map_err(|err| err.to_string())
}

/// 写入迷你态会话并刷新托盘勾选；前端由 `app-session-changed` 驱动切换布局。
pub fn set_mini<R: Runtime>(app: &AppHandle<R>, mini: bool) -> Result<(), String> {
    session::update(app, |s| s.monitor.mini = mini)?;
    tray::refresh_menu(app);
    Ok(())
}

/// 翻转迷你态；在异步线程执行，避免主线程回调里写盘。
pub fn toggle_mini<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let next = !session::read(&app).monitor.mini;
        let _ = set_mini(&app, next);
    });
}

/// 前端算出的逻辑尺寸写入 OS 窗（迷你 ↔ 完整 / 温度加宽）。
pub fn apply_size<R: Runtime>(app: &AppHandle<R>, width: f64, height: f64) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return Ok(());
    };
    let size = LogicalSize::new(width, height);
    // 部分平台对非 resizable 窗忽略程序化尺寸
    let _ = window.set_resizable(true);
    let result = window.set_size(size);
    let _ = window.set_resizable(false);
    result.map_err(|err| err.to_string())
}

/// 窗已销毁且仍标记启用时：拨回 false 并写盘通知。
///
/// 开/关流程持有锁时忽略，避免快切时旧窗 Destroyed 误伤新窗。
pub fn on_destroyed<R: Runtime>(app: &AppHandle<R>, state: &ToolsState) {
    {
        let Ok(_guard) = state.monitor_lifecycle.try_lock() else {
            return;
        };
        if !state.monitor_enabled() || app.get_webview_window(window_labels::MONITOR).is_some() {
            return;
        }
        state.set_monitor_enabled(false);
    }

    let Ok(mut next) = settings::read_app_settings(app) else {
        return;
    };
    if !next.monitor.enabled {
        return;
    }
    next.monitor.enabled = false;
    let _ = crate::settings::apply_app_settings(app, state, &next);
}

/// 已有窗则显示；否则按占位尺寸建窗并保持隐藏。
/// 真实尺寸与显现由前端量完内容后请求（mac 毛玻璃不会先闪一块占位窗）。
fn open<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    if let Some(existing) = app.get_webview_window(window_labels::MONITOR) {
        let _ = existing.unminimize();
        match existing.show() {
            Ok(()) => return Ok(()),
            Err(_) => {
                let _ = existing.destroy();
                wait_gone(app);
            }
        }
    }

    let settings = settings::read_app_settings(app).unwrap_or_default();

    let builder = WebviewWindowBuilder::new(
        app,
        window_labels::MONITOR,
        WebviewUrl::App("index.html".into()),
    )
    .title("监视器")
    .inner_size(PLACEHOLDER_SIZE.0, PLACEHOLDER_SIZE.1)
    .resizable(false)
    .maximizable(false)
    .minimizable(false)
    .focusable(false)
    .focused(false)
    .decorations(false)
    .transparent(true)
    .always_on_top(settings.monitor.pinned)
    .skip_taskbar(true)
    .shadow(false)
    .visible(false)
    .visible_on_all_workspaces(true);

    #[cfg(windows)]
    let builder = builder.drag_and_drop(false).no_redirection_bitmap(true);

    let window = builder.build()?;

    window_chrome::apply_to(&window);
    Ok(())
}

fn destroy<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return Ok(());
    };

    match window.destroy() {
        Ok(()) => {}
        Err(err) => {
            let msg = err.to_string();
            // 快切时窗可能已在拆
            if !msg.to_ascii_lowercase().contains("webview reference") {
                return Err(msg);
            }
        }
    }

    wait_gone(app);
    Ok(())
}

fn wait_gone<R: Runtime>(app: &AppHandle<R>) {
    for _ in 0..50 {
        if app.get_webview_window(window_labels::MONITOR).is_none() {
            return;
        }
        std::thread::sleep(Duration::from_millis(10));
    }
}
