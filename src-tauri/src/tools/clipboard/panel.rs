//! 剪贴板历史面板窗：热键切换显示（居中）、Esc / 失焦收起。

use tauri::{AppHandle, Emitter, Manager, Runtime, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use super::super::ToolsState;
use crate::shell::{window_chrome, window_labels};

const PANEL_SIZE: (f64, f64) = (440.0, 540.0);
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

fn toggle_inner<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let state = app.state::<ToolsState>();
    let _guard = state
        .clipboard_panel_lifecycle
        .lock()
        .map_err(|_| "tools state poisoned".to_string())?;
    if !state.clipboard_enabled() {
        return Ok(());
    }

    if let Some(window) = app.get_webview_window(window_labels::CLIPBOARD) {
        if window.is_visible().unwrap_or(false) {
            window.hide().map_err(|err| err.to_string())?;
        } else {
            show_panel(app, &window)?;
        }
        return Ok(());
    }
    open(app)
}

fn open<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let builder = WebviewWindowBuilder::new(
        app,
        window_labels::CLIPBOARD,
        WebviewUrl::App("index.html".into()),
    )
    .title("LiliaKit Clipboard")
    .inner_size(PANEL_SIZE.0, PANEL_SIZE.1)
    .resizable(false)
    .maximizable(false)
    .minimizable(false)
    .decorations(false)
    .transparent(true)
    .always_on_top(true)
    .skip_taskbar(true)
    .shadow(false)
    .visible(false)
    .visible_on_all_workspaces(true);

    #[cfg(windows)]
    let builder = builder.drag_and_drop(false).no_redirection_bitmap(true);

    let window = builder.build().map_err(|err| err.to_string())?;
    window_chrome::apply_to(&window);
    show_panel(app, &window)
}

fn show_panel<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>) -> Result<(), String> {
    let _ = window.center();
    window.show().map_err(|err| err.to_string())?;
    window.set_focus().map_err(|err| err.to_string())?;
    let _ = app.emit(EVENT_CLIPBOARD_PANEL_SHOWN, ());
    Ok(())
}

/// 隐藏面板（Esc 由前端触发；点到别处由窗口失焦事件触发）。
pub fn hide<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let Some(window) = app.get_webview_window(window_labels::CLIPBOARD) else {
        return Ok(());
    };
    window.hide().map_err(|err| err.to_string())
}
