//! 剪贴板历史 IPC。

use tauri::{AppHandle, State};

use super::{panel, store, ClipboardEntry, ClipboardHistory};

/// 读取剪贴板历史（最新在前）。
#[tauri::command]
pub fn load_clipboard_history(
    history: State<'_, ClipboardHistory>,
) -> Result<Vec<ClipboardEntry>, String> {
    store::list(&history)
}

/// 删除一条剪贴板历史，返回更新后的列表。
#[tauri::command]
pub fn delete_clipboard_entry(
    app: AppHandle,
    history: State<'_, ClipboardHistory>,
    id: u64,
) -> Result<Vec<ClipboardEntry>, String> {
    store::delete(&app, &history, id)
}

/// 清空剪贴板历史，返回空列表。
#[tauri::command]
pub fn clear_clipboard_history(
    app: AppHandle,
    history: State<'_, ClipboardHistory>,
) -> Result<Vec<ClipboardEntry>, String> {
    store::clear(&app, &history)
}

/// 收起剪贴板面板（Esc）。
#[tauri::command]
pub fn hide_clipboard_panel(app: AppHandle) -> Result<(), String> {
    panel::hide(&app)
}
