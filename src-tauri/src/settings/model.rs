//! 设置文档类型（与前端 `AppSettings` 对齐）。

use serde::{Deserialize, Serialize};

/// 外观偏好：跟随系统，或固定 Catppuccin 主题名。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AppearancePreference {
    System,
    Latte,
    Mocha,
}

/// 界面语言偏好：跟随系统，或固定中/英。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum LocalePreference {
    System,
    Zh,
    En,
}

/// 已解析的界面语言（无 system）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AppLocale {
    Zh,
    En,
}

/// 通用设置分组（外观等；非工具运行态）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneralSettings {
    pub appearance: AppearancePreference,
    pub locale: LocalePreference,
    /// 登录时启动；自启进程带 `--startup`，主窗静默进托盘
    pub launch_at_login: bool,
}

/// 监视器工具偏好。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorSettings {
    /// 是否启用（保存后装载/卸载浮窗）
    pub enabled: bool,
    /// 是否置顶（开窗时应用；设置页可改）
    pub pinned: bool,
    /// mini / full 模式切换全局快捷键 accel；空字符串 = 未绑定
    pub mode_hotkey: String,
}

/// 剪贴板历史工具偏好。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipboardSettings {
    /// 是否启用（后台记录 + 面板热键）
    pub enabled: bool,
    /// 弹出历史面板全局快捷键 accel；空字符串 = 未绑定
    pub panel_hotkey: String,
    /// 历史最多保留条数
    pub max_entries: usize,
}

/// 应用偏好设置（按分组：通用 + 各工具）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub general: GeneralSettings,
    pub monitor: MonitorSettings,
    pub clipboard: ClipboardSettings,
}

impl Default for AppSettings {
    fn default() -> Self {
        serde_json::from_str(include_str!("default_settings.json"))
            .expect("default_settings.json must deserialize to AppSettings")
    }
}
