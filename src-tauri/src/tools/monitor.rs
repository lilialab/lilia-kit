//! 监视器浮窗工具：窗口生命周期与运行态对齐。

mod commands;
mod lifecycle;
mod window;

pub use commands::{set_monitor_mini, show_monitor_window, sync_monitor_window_size};
pub use lifecycle::{apply_from_settings, on_destroyed, toggle_mini};
