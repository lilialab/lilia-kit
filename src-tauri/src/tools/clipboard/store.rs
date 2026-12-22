//! 剪贴板历史存储：纯文本、跳过与最新一条重复的内容、可配置条数上限、单条 50KB 上限。

use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, Runtime};

const HISTORY_FILE: &str = "clipboard-history.json";
const EVENT_CLIPBOARD_HISTORY_CHANGED: &str = "clipboard-history-changed";

/// 单条文本最大字节数；超出不记录
pub const MAX_TEXT_BYTES: usize = 50 * 1024;

/// 一条剪贴板历史
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipboardEntry {
    pub id: u64,
    pub text: String,
    /// 记录时间（Unix 毫秒）
    pub created_at: u64,
}

/// 共享历史状态：内存为准，每次变更落盘并广播。
pub struct ClipboardHistory {
    entries: Mutex<Vec<ClipboardEntry>>,
    max_entries: AtomicUsize,
}

impl ClipboardHistory {
    pub fn new() -> Self {
        Self {
            entries: Mutex::new(Vec::new()),
            // 冷启动在 init 中按设置写入
            max_entries: AtomicUsize::new(0),
        }
    }

    fn lock(&self) -> Result<std::sync::MutexGuard<'_, Vec<ClipboardEntry>>, String> {
        self.entries
            .lock()
            .map_err(|_| "clipboard history state poisoned".to_string())
    }

    fn max_entries(&self) -> usize {
        self.max_entries.load(Ordering::SeqCst)
    }

    pub(super) fn set_max_entries(&self, max_entries: usize) {
        self.max_entries.store(max_entries.max(1), Ordering::SeqCst);
    }
}

/// 文本是否值得记录：非空白且不超过上限。
pub fn is_recordable(text: &str) -> bool {
    !text.trim().is_empty() && text.len() <= MAX_TEXT_BYTES
}

/// 把新文本并入历史（纯逻辑）：与最新一条相同则跳过，否则插到最前并截断上限；返回是否有变化。
pub fn push_entry(
    entries: &mut Vec<ClipboardEntry>,
    id: u64,
    created_at: u64,
    text: &str,
    max_entries: usize,
) -> bool {
    if entries.first().is_some_and(|entry| entry.text == text) {
        return false;
    }
    entries.insert(
        0,
        ClipboardEntry {
            id,
            text: text.to_string(),
            created_at,
        },
    );
    entries.truncate(max_entries.max(1));
    true
}

fn history_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    Ok(dir.join(HISTORY_FILE))
}

fn load_file<R: Runtime>(app: &AppHandle<R>) -> Vec<ClipboardEntry> {
    let Ok(path) = history_path(app) else {
        return Vec::new();
    };
    fs::read_to_string(path)
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

fn save_file<R: Runtime>(app: &AppHandle<R>, entries: &[ClipboardEntry]) -> Result<(), String> {
    let path = history_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    let text = serde_json::to_string_pretty(entries).map_err(|error| error.to_string())?;
    fs::write(path, text).map_err(|error| error.to_string())
}

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

fn next_id(entries: &[ClipboardEntry], now: u64) -> u64 {
    let mut id = now;
    while entries.iter().any(|entry| entry.id == id) {
        id = id.wrapping_add(1);
    }
    id
}

fn emit_changed<R: Runtime>(app: &AppHandle<R>, entries: &[ClipboardEntry]) {
    let _ = app.emit(EVENT_CLIPBOARD_HISTORY_CHANGED, entries);
}

/// 读盘载入内存（文件缺失 / 损坏回落为空），按配置条数截断。
pub fn init<R: Runtime>(app: &AppHandle<R>, history: &ClipboardHistory, max_entries: usize) {
    history.set_max_entries(max_entries);
    let mut entries = load_file(app);
    entries.truncate(history.max_entries());
    match history.lock() {
        Ok(mut guard) => *guard = entries,
        Err(err) => eprintln!("clipboard history init: {err}"),
    }
}

/// 当前历史快照（最新在前）。
pub fn list(history: &ClipboardHistory) -> Result<Vec<ClipboardEntry>, String> {
    Ok(history.lock()?.clone())
}

/// 记录一条新文本：跳过与最新一条重复的内容、超限截断、落盘并广播；无变化不写盘。
pub fn record<R: Runtime>(
    app: &AppHandle<R>,
    history: &ClipboardHistory,
    text: &str,
) -> Result<bool, String> {
    if !is_recordable(text) {
        return Ok(false);
    }
    let mut guard = history.lock()?;
    let now = now_millis();
    let id = next_id(&guard, now);
    let max_entries = history.max_entries();
    let mut next = guard.clone();
    if !push_entry(&mut next, id, now, text, max_entries) {
        return Ok(false);
    }
    save_file(app, &next)?;
    *guard = next.clone();
    emit_changed(app, &next);
    Ok(true)
}

/// 删除单条；返回更新后的历史。
pub fn delete<R: Runtime>(
    app: &AppHandle<R>,
    history: &ClipboardHistory,
    id: u64,
) -> Result<Vec<ClipboardEntry>, String> {
    let mut guard = history.lock()?;
    if !guard.iter().any(|entry| entry.id == id) {
        return Ok(guard.clone());
    }
    let next: Vec<ClipboardEntry> = guard.iter().filter(|entry| entry.id != id).cloned().collect();
    save_file(app, &next)?;
    *guard = next.clone();
    emit_changed(app, &next);
    Ok(next)
}

/// 清空全部历史；返回空列表。
pub fn clear<R: Runtime>(
    app: &AppHandle<R>,
    history: &ClipboardHistory,
) -> Result<Vec<ClipboardEntry>, String> {
    let mut guard = history.lock()?;
    if guard.is_empty() {
        return Ok(Vec::new());
    }
    save_file(app, &[])?;
    guard.clear();
    emit_changed(app, &[]);
    Ok(Vec::new())
}

#[cfg(test)]
mod tests {
    use super::{push_entry, is_recordable, ClipboardEntry, MAX_TEXT_BYTES};

    fn entry(id: u64, created_at: u64, text: &str) -> ClipboardEntry {
        ClipboardEntry {
            id,
            text: text.to_string(),
            created_at,
        }
    }

    #[test]
    fn ignores_front_duplicate() {
        let mut entries = vec![entry(1, 10, "a")];
        assert!(!push_entry(&mut entries, 2, 20, "a", 200));
        assert_eq!(entries, vec![entry(1, 10, "a")]);
    }

    #[test]
    fn adds_duplicate_when_not_latest() {
        let mut entries = vec![entry(1, 10, "a"), entry(2, 20, "b"), entry(3, 30, "c")];
        assert!(push_entry(&mut entries, 4, 40, "c", 200));
        assert_eq!(
            entries,
            vec![
                entry(4, 40, "c"),
                entry(1, 10, "a"),
                entry(2, 20, "b"),
                entry(3, 30, "c")
            ]
        );
    }

    #[test]
    fn caps_at_custom_limit() {
        let mut entries = vec![entry(1, 10, "a"), entry(2, 20, "b")];
        assert!(push_entry(&mut entries, 3, 30, "c", 2));
        assert_eq!(entries, vec![entry(3, 30, "c"), entry(1, 10, "a")]);
    }

    #[test]
    fn recordable_rules() {
        assert!(!is_recordable(""));
        assert!(!is_recordable("  \n\t "));
        assert!(is_recordable("hello"));
        assert!(is_recordable(&"a".repeat(MAX_TEXT_BYTES)));
        assert!(!is_recordable(&"a".repeat(MAX_TEXT_BYTES + 1)));
    }
}
