import {
  afterNextRender,
  DestroyRef,
  ElementRef,
  inject,
  Injectable,
  Injector,
} from '@angular/core';

import { getSystemMetrics } from '@/app/lib/tauri/metrics';
import {
  onMonitorToggle,
  setMonitorMini,
  setMonitorWindowVisible,
  syncMonitorWindowSize,
} from '@/app/lib/tauri/monitor';
import { loadAppSession, onAppSessionChanged } from '@/app/lib/tauri/session';

import { MonitorStore } from './monitor.store';

const REFRESH_MS = 2000;
/** 与 CSS `--monitor-fade-ms` 对齐；无 transition 时作兜底 */
const FADE_MS = 180;

interface ShellSize {
  width: number;
  height: number;
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * 监视浮窗编排：显隐淡入淡出、迷你切换、会话订阅与指标轮询。
 * 与 `MonitorPage` 同生命周期（providers）。
 */
@Injectable()
export class MonitorLifecycleService {
  private readonly monitor = inject(MonitorStore);
  private readonly injector = inject(Injector);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);

  private hideTimer: number | undefined;
  /** 最近一次成功写入 OS 窗的尺寸 */
  private syncedSize: ShellSize | undefined;

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.boot(destroyRef);
    destroyRef.onDestroy(() => this.dispose());
  }

  /* -------------------------------------------------------------------------- */
  /* 显隐                                                                       */
  /* -------------------------------------------------------------------------- */

  async toggle(): Promise<void> {
    if (this.monitor.revealed()) {
      this.hide();
      return;
    }
    await this.show();
  }

  private hide(): void {
    this.clearHideTimer();
    this.monitor.setRevealed(false);
    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = undefined;
      void setMonitorWindowVisible(false);
    }, FADE_MS);
  }

  private async show(): Promise<void> {
    this.clearHideTimer();
    // 隐藏期间内容可能已变，显现前先对齐窗尺寸
    await this.applyWindowSize();
    await setMonitorWindowVisible(true);
    requestAnimationFrame(() => this.monitor.setRevealed(true));
  }

  /* -------------------------------------------------------------------------- */
  /* 迷你 ↔ 完整                                                                */
  /* -------------------------------------------------------------------------- */

  /** 浮窗双击：翻转迷你态并写会话（布局由 session 事件驱动） */
  toggleMini(): void {
    void setMonitorMini(!this.monitor.mini());
  }

  /* -------------------------------------------------------------------------- */
  /* 启动                                                                       */
  /* -------------------------------------------------------------------------- */

  private boot(destroyRef: DestroyRef): void {
    void this.revealFromSession().finally(() => this.startMetricsPolling(destroyRef));

    void onAppSessionChanged((session) => {
      if (session.monitor.mini === this.monitor.mini()) {
        return;
      }
      this.monitor.setMini(session.monitor.mini);
      void this.applyWindowSize();
    }).then((unlisten) => destroyRef.onDestroy(unlisten));

    void onMonitorToggle(() => {
      void this.toggle();
    }).then((unlisten) => destroyRef.onDestroy(unlisten));
  }

  /** 探测会话与首批指标 → 对齐窗尺寸 → 显现；探测失败写 error 照常显现 */
  private async revealFromSession(): Promise<void> {
    let visible = true;
    try {
      const session = await loadAppSession();
      visible = session.monitor.visible;
      this.monitor.setMini(session.monitor.mini);
      this.monitor.setMetrics(await getSystemMetrics());
    } catch (err) {
      this.reportError(err);
    }
    await this.applyWindowSize();
    if (!visible) {
      return;
    }
    await setMonitorWindowVisible(true);
    requestAnimationFrame(() => this.monitor.setRevealed(true));
  }

  private startMetricsPolling(destroyRef: DestroyRef): void {
    const tick = (): void => {
      void getSystemMetrics()
        .then((metrics) => this.monitor.setMetrics(metrics))
        .catch((err: unknown) => this.reportError(err))
        .finally(() => {
          // 错误态 / 加载态 / 温度块可能变化，渲染后对齐窗尺寸（尺寸未变则跳过 IPC）
          void this.applyWindowSize();
        });
    };

    const refreshTimer = window.setInterval(tick, REFRESH_MS);
    destroyRef.onDestroy(() => window.clearInterval(refreshTimer));
  }

  /* -------------------------------------------------------------------------- */
  /* 窗尺寸                                                                     */
  /* -------------------------------------------------------------------------- */

  /** 下一帧渲染后量 `.monitor-shell` 并对齐 OS 窗 */
  private async applyWindowSize(): Promise<void> {
    await new Promise<void>((resolve) => {
      afterNextRender(() => resolve(), { injector: this.injector });
    });
    await this.syncShellSize();
  }

  private shellEl(): HTMLElement | null {
    return this.hostEl.nativeElement.querySelector<HTMLElement>('.monitor-shell');
  }

  /** 量 `.monitor-shell` 并对齐 OS 窗；尺寸有变化才写，失败写 error 下次触发重试 */
  private async syncShellSize(): Promise<void> {
    const el = this.shellEl();
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const size: ShellSize = { width: Math.ceil(rect.width), height: Math.ceil(rect.height) };
    if (this.syncedSize?.width === size.width && this.syncedSize.height === size.height) {
      return;
    }
    try {
      await syncMonitorWindowSize(size.width, size.height);
      this.syncedSize = size;
    } catch (err) {
      this.reportError(err);
    }
  }

  private reportError(err: unknown): void {
    this.monitor.setError(errorText(err));
  }

  private dispose(): void {
    this.clearHideTimer();
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = undefined;
    }
  }
}
