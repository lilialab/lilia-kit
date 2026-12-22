//! 监视器浮窗 IPC。

use tauri::{AppHandle, State};

use super::lifecycle::set_mini;
use super::window::{apply_size, show_window};
use crate::tools::ToolsState;

/// 前端量完尺寸后请求显示监视窗（建窗时保持隐藏，避免先闪占位窗）。
#[tauri::command]
pub async fn show_monitor_window(
    app: AppHandle,
    state: State<'_, ToolsState>,
) -> Result<(), String> {
    show_window(&app, &state)
}

/// 前端算出逻辑尺寸后写入 OS 窗。
#[tauri::command]
pub fn sync_monitor_window_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    apply_size(&app, width, height)
}

/// 写入迷你态会话（托盘 / 浮窗双击共用）。
#[tauri::command]
pub fn set_monitor_mini(app: AppHandle, mini: bool) -> Result<(), String> {
    set_mini(&app, mini)
}
