import { invoke } from '@tauri-apps/api/core';

/** 量完内容尺寸后请求显示监视窗（建窗时保持隐藏，避免先闪占位窗） */
export function showMonitorWindow(): Promise<void> {
  return invoke('show_monitor_window');
}

/** 将量到的内容尺寸写入 OS 窗（启动 / 迷你切换后） */
export function syncMonitorWindowSize(width: number, height: number): Promise<void> {
  return invoke('sync_monitor_window_size', { width, height });
}

/** 写入迷你态会话；落盘后由 `app-session-changed` 驱动布局切换 */
export function setMonitorMini(mini: boolean): Promise<void> {
  return invoke('set_monitor_mini', { mini });
}
