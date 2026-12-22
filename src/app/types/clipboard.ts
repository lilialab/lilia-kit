/** 一条剪贴板历史（与 Rust `ClipboardEntry` 对齐） */
export interface ClipboardEntry {
  id: number;
  text: string;
  /** 记录时间（Unix 毫秒） */
  createdAt: number;
}
