//! 托盘菜单：文案、构建与点击分发。

use std::sync::{Arc, Mutex};

use tauri::{
    AppHandle, Manager, Runtime,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
};

use crate::session;
use crate::settings::model::AppLocale;
use crate::tools;

use super::window_labels;

const MENU_MONITOR_TOGGLE: &str = "monitor-toggle";
const MENU_MONITOR_MINI: &str = "monitor-mini";
const MENU_SETTINGS: &str = "settings";
const MENU_QUIT: &str = "quit";

trait SetMenuChecked: Send + Sync {
    fn set_menu_checked(&self, checked: bool);
}

impl<R: Runtime> SetMenuChecked for CheckMenuItem<R> {
    fn set_menu_checked(&self, checked: bool) {
        let _ = self.set_checked(checked);
    }
}

/// 两个监视器勾选项的活句柄；与已挂载菜单共享同一实例。
struct CheckedItems {
    monitor_visible: Arc<dyn SetMenuChecked>,
    monitor_mini: Arc<dyn SetMenuChecked>,
}

/// 由 `lib` `manage`；未建托盘前为 `None`。
pub struct TrayMenuState(Mutex<Option<CheckedItems>>);

impl TrayMenuState {
    pub fn new() -> Self {
        Self(Mutex::new(None))
    }
}

/// 按语言、监视器显隐与迷你态构建托盘菜单，并缓存勾选项句柄。
pub fn build<R: Runtime>(
    app: &AppHandle<R>,
    locale: AppLocale,
    state: &TrayMenuState,
) -> tauri::Result<Menu<R>> {
    let monitor_visible = is_monitor_visible(app);
    let mini = session::read(app).monitor.mini;
    let (monitor_label, monitor_mini_label, settings_label, quit_label) = match locale {
        AppLocale::Zh => ("监视器", "监视器 · 迷你", "设置", "退出"),
        AppLocale::En => ("Monitor", "Monitor · Mini", "Settings", "Quit"),
    };
    let monitor_toggle = CheckMenuItem::with_id(
        app,
        MENU_MONITOR_TOGGLE,
        monitor_label,
        true,
        monitor_visible,
        None::<&str>,
    )?;
    let monitor_mini = CheckMenuItem::with_id(
        app,
        MENU_MONITOR_MINI,
        monitor_mini_label,
        true,
        mini,
        None::<&str>,
    )?;
    let sep = PredefinedMenuItem::separator(app)?;
    let settings = MenuItem::with_id(app, MENU_SETTINGS, settings_label, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, quit_label, true, None::<&str>)?;

    if let Ok(mut guard) = state.0.lock() {
        *guard = Some(CheckedItems {
            monitor_visible: Arc::new(monitor_toggle.clone()),
            monitor_mini: Arc::new(monitor_mini.clone()),
        });
    }

    Menu::with_items(app, &[&monitor_toggle, &monitor_mini, &sep, &settings, &quit])
}

/// 监视器显隐 / 迷你态变化后，更新两项勾选。
pub fn refresh_checked<R: Runtime>(app: &AppHandle<R>, state: &TrayMenuState, mini: bool) {
    let Ok(guard) = state.0.lock() else {
        return;
    };
    let Some(items) = guard.as_ref() else {
        return;
    };
    items.monitor_visible.set_menu_checked(is_monitor_visible(app));
    items.monitor_mini.set_menu_checked(mini);
}

/// 托盘菜单项点击。
pub fn on_event<R: Runtime>(app: &AppHandle<R>, id: &str) {
    match id {
        MENU_MONITOR_TOGGLE => tools::monitor::emit_toggle(app),
        MENU_MONITOR_MINI => toggle_monitor_mini(app),
        MENU_SETTINGS => super::tray::show_main_window(app),
        MENU_QUIT => app.exit(0),
        _ => {}
    }
}

/// 迷你态翻转并写会话；前端收到事件后换布局并对齐窗尺寸。
///
/// 放异步线程：菜单回调在主线程，写盘不占主线程。
fn toggle_monitor_mini<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let next = !session::read(&app).monitor.mini;
        let _ = tools::monitor::set_mini(&app, next);
    });
}

fn is_monitor_visible<R: Runtime>(app: &AppHandle<R>) -> bool {
    app.get_webview_window(window_labels::MONITOR)
        .and_then(|window| window.is_visible().ok())
        .unwrap_or(false)
}
