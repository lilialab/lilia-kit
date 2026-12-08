import { invoke } from '@tauri-apps/api/core';
import type { UnlistenFn } from '@tauri-apps/api/event';
import { listen } from '@tauri-apps/api/event';

import type { AppSession } from '@/app/types/appSession';

const EVENT_APP_SESSION_CHANGED = 'app-session-changed';

/** 读取会话视图状态；Rust 侧缺字段回落到默认 */
export async function loadAppSession(): Promise<AppSession> {
  return invoke<AppSession>('load_app_session');
}

/** 订阅会话状态变更（完整 AppSession） */
export async function onAppSessionChanged(
  handler: (session: AppSession) => void,
): Promise<UnlistenFn> {
  return listen<AppSession>(EVENT_APP_SESSION_CHANGED, (event) => {
    handler(event.payload);
  });
}
