import { openUrl } from '@tauri-apps/plugin-opener';

/** 用系统默认浏览器打开链接；失败返回 false */
export async function openExternalUrl(href: string): Promise<boolean> {
  try {
    await openUrl(href);
    return true;
  } catch {
    return false;
  }
}
