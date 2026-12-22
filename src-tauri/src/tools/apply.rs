//! 工具跨域生命周期：按设置对齐各工具运行态。

use tauri::{AppHandle, Runtime};

use crate::settings::model::AppSettings;

use super::{ToolsState, clipboard, monitor};

/// 按已保存 settings 对齐全部工具运行态（启用窗等）。
pub fn apply_from_settings<R: Runtime>(
    app: &AppHandle<R>,
    state: &ToolsState,
    settings: &AppSettings,
) -> Result<(), String> {
    monitor::apply_from_settings(app, state, &settings.monitor)?;
    clipboard::apply_from_settings(app, state, &settings.clipboard)?;
    Ok(())
}
