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

/** 按设置对齐监视窗尺寸（迷你 ↔ 完整）；由前端动画淡出后调用 */
export function syncMonitorWindowSize(): Promise<void> {
  return invoke('sync_monitor_window_size');
}

/** 写入迷你态会话；落盘后由 `app-session-changed` 驱动切换动画 */
export function setMonitorMini(mini: boolean): Promise<void> {
  return invoke('set_monitor_mini', { mini });
}
