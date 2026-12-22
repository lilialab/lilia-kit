import type { ClipboardEntry } from '@/app/types/clipboard';

/** 按关键词筛选剪贴板历史（大小写不敏感）；空关键词返回全部 */
export function filterClipboardEntries(
  entries: readonly ClipboardEntry[],
  query: string,
): ClipboardEntry[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) {
    return [...entries];
  }
  return entries.filter((entry) => entry.text.toLowerCase().includes(keyword));
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 格式化剪贴板条目的本地时间：当天显示 HH:mm，其它日期显示 MM-DD HH:mm */
export function formatClipboardTime(timestamp: number, now: number = Date.now()): string {
  const date = new Date(timestamp);
  const current = new Date(now);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const sameDay = date.getFullYear() === current.getFullYear()
    && date.getMonth() === current.getMonth()
    && date.getDate() === current.getDate();
  return sameDay ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`;
}
