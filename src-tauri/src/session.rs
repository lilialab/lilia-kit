//! 会话视图状态：跨启动记住的界面形态。
//!
//! 与 `settings` 分开：这些字段不进设置页，也不参与「保存」，由托盘与窗口生命周期直接写盘。

use std::fs;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, Runtime};

const SESSION_FILE: &str = "session.json";
const EVENT_APP_SESSION_CHANGED: &str = "app-session-changed";

/// 监视器视图状态。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MonitorSession {
    /// 浮窗是否显示（OS 层）
    pub visible: bool,
    /// 迷你态：浮窗只留图标
    pub mini: bool,
}

impl Default for MonitorSession {
    fn default() -> Self {
        Self {
            visible: true,
            mini: false,
        }
    }
}

/// 应用会话状态（缺字段按各自默认补齐）。
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSession {
    pub monitor: MonitorSession,
}

fn session_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    Ok(dir.join(SESSION_FILE))
}

/// 读会话状态；文件缺失或损坏都回落到默认（视图状态不该阻塞操作）。
pub fn read<R: Runtime>(app: &AppHandle<R>) -> AppSession {
    let Ok(path) = session_path(app) else {
        return AppSession::default();
    };
    fs::read_to_string(&path)
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

fn write<R: Runtime>(app: &AppHandle<R>, session: &AppSession) -> Result<(), String> {
    let path = session_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    let text = serde_json::to_string_pretty(session).map_err(|error| error.to_string())?;
    fs::write(path, text).map_err(|error| error.to_string())
}

/// 改一处会话状态：读 → 改 → 写盘 → 通知前端。
pub fn update<R: Runtime>(
    app: &AppHandle<R>,
    change: impl FnOnce(&mut AppSession),
) -> Result<AppSession, String> {
    let mut session = read(app);
    change(&mut session);
    write(app, &session)?;
    let _ = app.emit(EVENT_APP_SESSION_CHANGED, &session);
    Ok(session)
}

/// 读会话状态（给前端定初始显隐与布局）。
#[tauri::command]
pub fn load_app_session(app: AppHandle) -> AppSession {
    read(&app)
}

#[cfg(test)]
mod tests {
    use super::AppSession;

    #[test]
    fn empty_object_uses_defaults() {
        let session: AppSession = serde_json::from_str("{}").expect("parse");
        assert!(session.monitor.visible);
        assert!(!session.monitor.mini);
    }

    #[test]
    fn partial_monitor_keeps_other_defaults() {
        let session: AppSession =
            serde_json::from_str(r#"{"monitor":{"mini":true}}"#).expect("parse");
        assert!(session.monitor.visible);
        assert!(session.monitor.mini);
    }

    #[test]
    fn parses_saved_shape() {
        let session: AppSession =
            serde_json::from_str(r#"{"monitor":{"visible":false,"mini":true}}"#).expect("parse");
        assert!(!session.monitor.visible);
        assert!(session.monitor.mini);
    }
}
