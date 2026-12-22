//! 工具域入口：共享状态与各工具子模块。

mod apply;
pub(crate) mod clipboard;
pub(crate) mod monitor;
mod state;

pub use apply::apply_from_settings;
pub use clipboard::{
    ClipboardHistory, clear_clipboard_history, delete_clipboard_entry, hide_clipboard_panel,
    load_clipboard_history,
};
pub use monitor::{set_monitor_mini, show_monitor_window, sync_monitor_window_size};
pub use state::ToolsState;
