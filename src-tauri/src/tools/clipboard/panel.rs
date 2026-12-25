//! 剪贴板历史面板窗：普通可调整窗口，热键切换显隐；位置由 window-state 记住。

use tauri::{AppHandle, Emitter, Manager, Runtime, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use super::super::ToolsState;
use crate::shell::window_labels;

const PANEL_SIZE: (f64, f64) = (380.0, 460.0);
const EVENT_CLIPBOARD_PANEL_SHOWN: &str = "clipboard-panel-shown";

/// 热键触发：异步切换面板，避免在主事件回调里建窗。
pub fn toggle<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Err(err) = toggle_inner(&app) {
            eprintln!("clipboard panel toggle failed: {err}");
        }
    });
}

/// 预创建隐藏面板，避免首次唤出时临时建窗卡顿。
pub fn prewarm<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let state = app.state::<ToolsState>();
    let _guard = state
        .clipboard_panel_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;
    ensure_window(app).map(|_| ())
}

fn toggle_inner<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let state = app.state::<ToolsState>();
    let _guard = state
        .clipboard_panel_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;
    if !state.clipboard_enabled() {
        return Ok(());
    }

    let window = ensure_window(app)?;
    let visible = window.is_visible().unwrap_or(false);
    if visible && !window.is_minimized().unwrap_or(false) {
        window.hide().map_err(|err| err.to_string())?;
    } else {
        show_panel(app, &window)?;
    }
    Ok(())
}

fn ensure_window<R: Runtime>(app: &AppHandle<R>) -> Result<WebviewWindow<R>, String> {
    if let Some(window) = app.get_webview_window(window_labels::CLIPBOARD) {
        return Ok(window);
    }
    let builder = WebviewWindowBuilder::new(
        app,
        window_labels::CLIPBOARD,
        WebviewUrl::App("index.html".into()),
    )
    .title("LiliaKit Clipboard")
    .inner_size(PANEL_SIZE.0, PANEL_SIZE.1)
    .center()
    .visible(false);

    builder.build().map_err(|err| err.to_string())
}

fn show_panel<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>) -> Result<(), String> {
    let _ = window.unminimize();
    window.show().map_err(|err| err.to_string())?;
    window.set_focus().map_err(|err| err.to_string())?;
    let _ = app.emit(EVENT_CLIPBOARD_PANEL_SHOWN, ());
    Ok(())
}

/// 隐藏面板（Esc / 关闭按钮触发）。
pub fn hide<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::CLIPBOARD) else {
        return Ok(());
    };
    window.hide().map_err(|err| err.to_string())
}
