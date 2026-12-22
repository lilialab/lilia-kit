//! 剪贴板历史工具：后台记录、面板窗与历史读写。

mod commands;
mod lifecycle;
mod panel;
mod store;
mod watcher;

pub use commands::{
    clear_clipboard_history, delete_clipboard_entry, hide_clipboard_panel, load_clipboard_history,
};
pub use lifecycle::{apply_from_settings, init, toggle_panel};
pub use store::{ClipboardEntry, ClipboardHistory};
