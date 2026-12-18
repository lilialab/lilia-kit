import { invoke } from '@tauri-apps/api/core';
import type { UnlistenFn } from '@tauri-apps/api/event';
import { listen } from '@tauri-apps/api/event';

const EVENT_MONITOR_TOGGLE = 'monitor-toggle';

/** 监听全局快捷键：仅通知，显隐由页面自行决定 */
export function onMonitorToggle(handler: () => void): Promise<UnlistenFn> {
  return listen(EVENT_MONITOR_TOGGLE, () => {
    handler();
  });
}

/** 请求监视窗 OS 显隐（show 可补建；hide 仅隐藏） */
export function setMonitorWindowVisible(visible: boolean): Promise<void> {
  return invoke('set_monitor_window_visible', { visible });
}

/** 将量到的内容尺寸写入 OS 窗（启动 / 迷你切换后） */
export function syncMonitorWindowSize(width: number, height: number): Promise<void> {
  return invoke('sync_monitor_window_size', { width, height });
}

/** 写入迷你态会话；落盘后由 `app-session-changed` 驱动切换动画 */
export function setMonitorMini(mini: boolean): Promise<void> {
  return invoke('set_monitor_mini', { mini });
}
