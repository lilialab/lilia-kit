import { DestroyRef, inject, Injectable } from '@angular/core';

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
/** 与 CSS `--monitor-swap-ms` 对齐：窗淡出后才换布局与窗尺寸 */
const SWAP_MS = 120;

/**
 * 监视浮窗编排：显隐淡入淡出、迷你切换、会话订阅与指标轮询。
 * 与 `MonitorPage` 同生命周期（providers）。
 */
@Injectable()
export class MonitorLifecycleService {
  private readonly monitor = inject(MonitorStore);

  private hideTimer: number | undefined;
  private swapTimer: number | undefined;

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
    await setMonitorWindowVisible(true);
    requestAnimationFrame(() => this.monitor.setRevealed(true));
  }

  /* -------------------------------------------------------------------------- */
  /* 迷你 ↔ 完整                                                                */
  /* -------------------------------------------------------------------------- */

  /** 浮窗双击：翻转迷你态并写会话（动画由 session 事件驱动） */
  toggleMini(): void {
    void setMonitorMini(!this.monitor.mini()).catch(() => {
      /* 写会话失败时保持当前布局 */
    });
  }

  /** 淡出 → 换布局 / 窗尺寸 → 淡入；切换途中打回原态则取消 */
  setMini(mini: boolean): void {
    const pending = this.swapTimer !== undefined;
    if (!pending && mini === this.monitor.mini()) {
      return;
    }

    this.clearSwapTimer();
    if (mini === this.monitor.mini()) {
      this.monitor.setSwitching(false);
      return;
    }

    this.monitor.setSwitching(true);
    this.swapTimer = window.setTimeout(() => {
      this.swapTimer = undefined;
      void this.swapLayout(mini);
    }, SWAP_MS);
  }

  private async swapLayout(mini: boolean): Promise<void> {
    try {
      await syncMonitorWindowSize();
    } catch {
      /* 尺寸对齐失败时保留原窗，布局照常切换 */
    }
    this.monitor.finishMiniSwitch(mini);
  }

  /* -------------------------------------------------------------------------- */
  /* 启动                                                                       */
  /* -------------------------------------------------------------------------- */

  private boot(destroyRef: DestroyRef): void {
    void this.revealFromSession();

    void onAppSessionChanged((session) => {
      if (session.monitor.mini === this.monitor.mini()) {
        return;
      }
      this.setMini(session.monitor.mini);
    }).then((unlisten) => destroyRef.onDestroy(unlisten));

    void onMonitorToggle(() => {
      void this.toggle();
    }).then((unlisten) => destroyRef.onDestroy(unlisten));

    this.startMetricsPolling(destroyRef);
  }

  /** 先按已存会话定好布局并对齐窗尺寸，再淡入（避免大窗配迷你内容） */
  private async revealFromSession(): Promise<void> {
    let visible = true;
    try {
      const session = await loadAppSession();
      this.monitor.setMini(session.monitor.mini);
      visible = session.monitor.visible;
      await syncMonitorWindowSize();
    } catch {
      /* 会话读或尺寸对齐失败：仍按已写入的布局淡入 */
    }
    if (!visible) {
      return;
    }
    requestAnimationFrame(() => this.monitor.setRevealed(true));
  }

  private startMetricsPolling(destroyRef: DestroyRef): void {
    const tick = (): void => {
      void getSystemMetrics()
        .then((metrics) => this.monitor.setMetrics(metrics))
        .catch((err: unknown) => {
          this.monitor.setError(err instanceof Error ? err.message : String(err));
        });
    };

    tick();
    const refreshTimer = window.setInterval(tick, REFRESH_MS);
    destroyRef.onDestroy(() => window.clearInterval(refreshTimer));
  }

  private dispose(): void {
    this.clearHideTimer();
    this.clearSwapTimer();
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== undefined) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = undefined;
    }
  }

  private clearSwapTimer(): void {
    if (this.swapTimer !== undefined) {
      window.clearTimeout(this.swapTimer);
      this.swapTimer = undefined;
    }
  }
}
