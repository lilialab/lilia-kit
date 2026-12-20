//! 系统托盘：图标、左键与菜单挂载。

use tauri::{AppHandle, Manager, Runtime, tray::TrayIconBuilder};
#[cfg(not(target_os = "macos"))]
use tauri::tray::{MouseButton, MouseButtonState, TrayIconEvent};

use super::{tray_menu, window_labels};
use crate::session;
use crate::settings::model::AppLocale;

const TRAY_ID: &str = "main";

/// 创建托盘图标与菜单。
pub fn setup<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let state = app.state::<tray_menu::TrayMenuState>();
    let menu = tray_menu::build(app, AppLocale::Zh, state.inner())?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip("LiliaKit")
        .on_menu_event(|app, event| {
            tray_menu::on_event(app, event.id().as_ref());
        });

    // mac 菜单栏：左键出菜单。Win/Linux：左键显隐设置窗，右键菜单。
    #[cfg(target_os = "macos")]
    {
        builder = builder.show_menu_on_left_click(true);
    }
    #[cfg(not(target_os = "macos"))]
    {
        builder = builder
            .show_menu_on_left_click(false)
            .on_tray_icon_event(|tray, event| {
                if let TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                } = event
                {
                    toggle_main_window(tray.app_handle());
                }
            });
    }

    // mac 菜单栏用模板图（原 tool-case 加粗，纯黑 + 透明底，随系统明暗自动反色）；其余平台仍用应用图标。
    #[cfg(target_os = "macos")]
    {
        builder = builder.icon_templated(tauri::include_image!("icons/tray-template.png"));
    }
    #[cfg(not(target_os = "macos"))]
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

/// 换语言：整表重建菜单。
pub fn apply_locale<R: Runtime>(app: &AppHandle<R>, locale: AppLocale) -> Result<(), String> {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return Ok(());
    };
    let state = app.state::<tray_menu::TrayMenuState>();
    let menu = tray_menu::build(app, locale, state.inner()).map_err(|err| err.to_string())?;
    tray.set_menu(Some(menu)).map_err(|err| err.to_string())?;
    Ok(())
}

/// 迷你态变化：更新托盘勾选。
pub fn refresh_menu<R: Runtime>(app: &AppHandle<R>) {
    let Some(state) = app.try_state::<tray_menu::TrayMenuState>() else {
        return;
    };
    tray_menu::refresh_checked(state.inner(), session::read(app).monitor.mini);
}

/// 显示并聚焦主窗（二次启动 / 托盘找回）。
pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window(window_labels::MAIN) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_main_window<R: Runtime>(app: &AppHandle<R>) {
    let Some(window) = app.get_webview_window(window_labels::MAIN) else {
        return;
    };
    match window.is_visible() {
        Ok(true) => {
            let _ = window.hide();
        }
        _ => {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}
