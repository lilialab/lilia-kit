//! 托盘菜单：文案、构建与点击分发。

use std::sync::{Arc, Mutex};

use tauri::{
    AppHandle, Runtime,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
};

use crate::session;
use crate::settings::model::AppLocale;
use crate::tools;

const MENU_MONITOR_MINI: &str = "monitor-mini";
const MENU_CLIPBOARD_PANEL: &str = "clipboard-panel";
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

/// 监视器迷你态勾选项的活句柄；与已挂载菜单共享同一实例。
struct CheckedItems {
    monitor_mini: Arc<dyn SetMenuChecked>,
}

/// 由 `lib` `manage`；未建托盘前为 `None`。
pub struct TrayMenuState(Mutex<Option<CheckedItems>>);

impl TrayMenuState {
    pub fn new() -> Self {
        Self(Mutex::new(None))
    }
}

/// 按语言与迷你态构建托盘菜单，并缓存勾选项句柄。
pub fn build<R: Runtime>(
    app: &AppHandle<R>,
    locale: AppLocale,
    state: &TrayMenuState,
) -> tauri::Result<Menu<R>> {
    let mini = session::read(app).monitor.mini;
    let (monitor_mini_label, clipboard_panel_label, settings_label, quit_label) = match locale {
        AppLocale::Zh => ("监视器 · 迷你", "剪贴板历史", "设置", "退出"),
        AppLocale::En => ("Monitor · Mini", "Clipboard History", "Settings", "Quit"),
    };
    let monitor_mini = CheckMenuItem::with_id(
        app,
        MENU_MONITOR_MINI,
        monitor_mini_label,
        true,
        mini,
        None::<&str>,
    )?;
    let sep = PredefinedMenuItem::separator(app)?;
    let clipboard_panel =
        MenuItem::with_id(app, MENU_CLIPBOARD_PANEL, clipboard_panel_label, true, None::<&str>)?;
    let settings = MenuItem::with_id(app, MENU_SETTINGS, settings_label, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, quit_label, true, None::<&str>)?;

    if let Ok(mut guard) = state.0.lock() {
        *guard = Some(CheckedItems {
            monitor_mini: Arc::new(monitor_mini.clone()),
        });
    }

    Menu::with_items(
        app,
        &[
            &monitor_mini,
            &clipboard_panel,
            &sep,
            &settings,
            &quit,
        ],
    )
}

/// 迷你态变化后，更新勾选。
pub fn refresh_checked(state: &TrayMenuState, mini: bool) {
    let Ok(guard) = state.0.lock() else {
        return
    };
    let Some(items) = guard.as_ref() else {
        return;
    };
    items.monitor_mini.set_menu_checked(mini);
}

/// 托盘菜单项点击。
pub fn on_event<R: Runtime>(app: &AppHandle<R>, id: &str) {
    match id {
        MENU_MONITOR_MINI => tools::monitor::toggle_mini(app),
        MENU_CLIPBOARD_PANEL => tools::clipboard::toggle_panel(app),
        MENU_SETTINGS => super::tray::show_main_window(app),
        MENU_QUIT => app.exit(0),
        _ => {}
    }
}
