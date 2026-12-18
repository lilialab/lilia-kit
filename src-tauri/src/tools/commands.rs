//! 工具域 IPC。

use tauri::{AppHandle, State};

use super::monitor;
use super::ToolsState;

/// 前端请求的监视器 OS 显隐（show 可补建窗；hide 仅隐藏）。
#[tauri::command]
pub async fn set_monitor_window_visible(
    app: AppHandle,
    state: State<'_, ToolsState>,
    visible: bool,
) -> Result<(), String> {
    monitor::set_window_visible(&app, &state, visible)
}

/// 前端算出逻辑尺寸后写入 OS 窗。
#[tauri::command]
pub fn sync_monitor_window_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    monitor::apply_size(&app, width, height)
}

/// 写入迷你态会话（托盘 / 浮窗双击共用）。
#[tauri::command]
pub fn set_monitor_mini(app: AppHandle, mini: bool) -> Result<(), String> {
    monitor::set_mini(&app, mini)
}
