//! 监视器浮窗：开/关、显隐执行、销毁回写。
//!
//! 快捷键只发 `monitor-toggle`；显隐节奏由前端决定后再 invoke。

use std::time::Duration;

use tauri::{
    AppHandle, Emitter, LogicalSize, Manager, Runtime, WebviewUrl, WebviewWindowBuilder,
};

use crate::session;
use crate::settings;
use crate::settings::model::MonitorSettings;
use crate::shell::{tray, window_chrome, window_labels};
use crate::tools::ToolsState;

const EVENT_MONITOR_TOGGLE: &str = "monitor-toggle";

/// 完整模式窗口尺寸（逻辑像素）
const FULL_WIDTH: f64 = 220.0;
const FULL_HEIGHT: f64 = 78.0;
/// 迷你态横排：CPU / 内存 / 网速（暂不含温度）
const MINI_ICON: f64 = 14.0;
const MINI_GAP: f64 = 8.0;
const MINI_PAD_X: f64 = 20.0;
const MINI_PAD_Y: f64 = 16.0;
const MINI_ITEMS: f64 = 3.0;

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
        // 启动恢复时按会话里的显隐；用户重新启用时 visible 已被重置为 true
        let visible = session::read(app).monitor.visible;
        open(app, visible).map_err(|err| err.to_string())
    } else {
        let result = destroy(app);
        if result.is_ok() {
            // 关掉后下次启用应可见，别把隐藏态留到下次
            let _ = session::update(app, |s| s.monitor.visible = true);
        }
        result
    };

    if result.is_err() {
        state.set_monitor_enabled(!enabled);
    } else {
        tray::refresh_menu(app);
    }
    result
}

/// 快捷键：仅向监视窗发 toggle 事件（未启用或无窗则忽略）。
pub fn emit_toggle<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<ToolsState>();
    if !state.monitor_enabled() {
        return;
    }
    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return;
    };
    let _ = window.emit(EVENT_MONITOR_TOGGLE, ());
}

/// 前端请求的 OS 显隐（show 可补建窗；hide 仅隐藏）。
pub(crate) fn set_window_visible<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
    visible: bool,
) -> Result<(), String> {
    if !state.monitor_enabled() {
        return Ok(());
    }

    let _guard = state
        .monitor_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;

    let result = if visible {
        open(app, visible).map_err(|err| err.to_string())
    } else {
        hide(app)
    };
    if result.is_ok() {
        let _ = session::update(app, |s| s.monitor.visible = visible);
        tray::refresh_menu(app);
    }
    result
}

/// 写入迷你态会话并刷新托盘勾选；前端由 `app-session-changed` 驱动切换动画。
pub fn set_mini<R: Runtime>(app: &AppHandle<R>, mini: bool) -> Result<(), String> {
    session::update(app, |s| s.monitor.mini = mini)?;
    tray::refresh_menu(app);
    Ok(())
}

/// 前端切换动画淡出后，按会话与设置对齐浮窗尺寸（迷你 ↔ 完整）。
pub fn apply_size<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return Ok(());
    };
    let size = current_size(app);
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

fn open<R: Runtime>(app: &AppHandle<R>, visible: bool) -> tauri::Result<()> {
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
    let size = window_size(session::read(app).monitor.mini);

    let builder = WebviewWindowBuilder::new(
        app,
        window_labels::MONITOR,
        WebviewUrl::App("index.html".into()),
    )
    .title("监视器")
    .inner_size(size.width, size.height)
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
    .visible(visible);

    #[cfg(windows)]
    let builder = builder.drag_and_drop(false).no_redirection_bitmap(true);

    let window = builder.build()?;

    window_chrome::apply_to(&window);
    Ok(())
}

fn hide<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::MONITOR) else {
        return Ok(());
    };
    window.hide().map_err(|err| err.to_string())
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

/// 按迷你态推导窗口尺寸；迷你为横排固定占地。
fn window_size(mini: bool) -> LogicalSize<f64> {
    if !mini {
        return LogicalSize::new(FULL_WIDTH, FULL_HEIGHT);
    }
    let width = MINI_PAD_X + MINI_ITEMS * MINI_ICON + (MINI_ITEMS - 1.0) * MINI_GAP;
    LogicalSize::new(width, MINI_ICON + MINI_PAD_Y)
}

fn current_size<R: Runtime>(app: &AppHandle<R>) -> LogicalSize<f64> {
    window_size(session::read(app).monitor.mini)
}

#[cfg(test)]
mod tests {
    use super::window_size;

    #[test]
    fn full_mode_keeps_fixed_size() {
        let size = window_size(false);
        assert_eq!(size.width, 220.0);
        assert_eq!(size.height, 78.0);
    }

    #[test]
    fn mini_mode_is_horizontal_row() {
        let size = window_size(true);
        assert_eq!(size.width, 78.0);
        assert_eq!(size.height, 30.0);
    }
}
