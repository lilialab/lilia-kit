//! 监视器生命周期：按设置 / 会话对齐运行态，销毁回写。

use tauri::{AppHandle, Manager, Runtime};

use crate::session;
use crate::settings;
use crate::settings::model::MonitorSettings;
use crate::shell::{tray, window_labels};
use crate::tools::ToolsState;

use super::window::{destroy, open};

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
