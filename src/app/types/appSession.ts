/** 监视器视图状态（托盘与窗口生命周期写入） */
export interface MonitorSession {
  /** 浮窗是否显示（OS 层） */
  visible: boolean;
  /** 迷你态：浮窗只留图标 */
  mini: boolean;
}

/** 会话视图状态（与 `AppSettings` 分开：不入设置页、不参与保存） */
export interface AppSession {
  monitor: MonitorSession;
}
