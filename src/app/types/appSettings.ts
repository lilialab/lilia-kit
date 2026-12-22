/** 真正工具 id（启用/热键等；不含「通用」设置分组） */
export type ToolId = 'monitor' | 'screenshot' | 'clipboard';

/** 设置侧栏分组（含通用） */
export type SettingsSectionId = 'general' | ToolId;

/** 运行平台（dataset / 热键文案） */
export const AppPlatform = {
  Win: 'win',
  Mac: 'mac',
} as const;
export type AppPlatform = (typeof AppPlatform)[keyof typeof AppPlatform];

/** Catppuccin 主题名（与 `data-theme` 一致） */
export const AppTheme = {
  Latte: 'latte',
  Mocha: 'mocha',
} as const;
export type AppThemeName = (typeof AppTheme)[keyof typeof AppTheme];

/** 外观偏好：跟随系统，或固定某一主题 */
export const Appearance = {
  System: 'system',
  Latte: AppTheme.Latte,
  Mocha: AppTheme.Mocha,
} as const;
export type AppearancePreference = (typeof Appearance)[keyof typeof Appearance];

/** 界面语言偏好：跟随系统，或固定中/英 */
export const LocalePreference = {
  System: 'system',
  Zh: 'zh',
  En: 'en',
} as const;
export type LocalePreference = (typeof LocalePreference)[keyof typeof LocalePreference];

/** 已解析的界面语言（无 system） */
export const AppLocale = {
  Zh: 'zh',
  En: 'en',
} as const;
export type AppLocale = (typeof AppLocale)[keyof typeof AppLocale];

/** 通用设置分组 */
export interface GeneralSettings {
  /** 跟随系统 / Latte / Mocha */
  appearance: AppearancePreference;
  /** 跟随系统 / 中文 / English */
  locale: LocalePreference;
  /** 登录时启动；自启时主窗静默进托盘 */
  launchAtLogin: boolean;
}

/** 监视器工具偏好 */
export interface MonitorSettings {
  /** 是否启用（保存后装载/卸载浮窗） */
  enabled: boolean;
  /** 是否置顶 */
  pinned: boolean;
  /** mini / full 模式切换全局快捷键 accel；空字符串 = 未绑定 */
  modeHotkey: string;
}

/** 剪贴板历史工具偏好 */
export interface ClipboardSettings {
  /** 是否启用（后台记录 + 面板热键） */
  enabled: boolean;
  /** 弹出历史面板全局快捷键 accel；空字符串 = 未绑定 */
  panelHotkey: string;
  /** 历史最多保留条数 */
  maxEntries: number;
}

/** 应用偏好设置（与 Rust `AppSettings` / settings.json 对齐，按分组） */
export interface AppSettings {
  general: GeneralSettings;
  monitor: MonitorSettings;
  clipboard: ClipboardSettings;
}
