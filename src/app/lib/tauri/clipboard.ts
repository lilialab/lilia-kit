import { invoke } from '@tauri-apps/api/core';
import type { UnlistenFn } from '@tauri-apps/api/event';
import { listen } from '@tauri-apps/api/event';

import type { ClipboardEntry } from '@/app/types/clipboard';

const EVENT_CLIPBOARD_HISTORY_CHANGED = 'clipboard-history-changed';
const EVENT_CLIPBOARD_PANEL_SHOWN = 'clipboard-panel-shown';

/** 读取剪贴板历史（最新在前） */
export function loadClipboardHistory(): Promise<ClipboardEntry[]> {
  return invoke('load_clipboard_history');
}

/** 删除一条历史，返回更新后的列表 */
export function deleteClipboardEntry(id: number): Promise<ClipboardEntry[]> {
  return invoke('delete_clipboard_entry', { id });
}

/** 清空历史，返回空列表 */
export function clearClipboardHistory(): Promise<ClipboardEntry[]> {
  return invoke('clear_clipboard_history');
}

/** 收起剪贴板面板（Esc） */
export function hideClipboardPanel(): Promise<void> {
  return invoke('hide_clipboard_panel');
}

/** 订阅历史变更（后台记录 / 删除 / 清空） */
export function onClipboardHistoryChanged(
  handler: (entries: ClipboardEntry[]) => void,
): Promise<UnlistenFn> {
  return listen<ClipboardEntry[]>(EVENT_CLIPBOARD_HISTORY_CHANGED, (event) => {
    handler(event.payload);
  });
}

/** 订阅面板弹出（每次热键显示时重置面板状态） */
export function onClipboardPanelShown(handler: () => void): Promise<UnlistenFn> {
  return listen(EVENT_CLIPBOARD_PANEL_SHOWN, () => {
    handler();
  });
}
