import {
  afterNextRender,
  DestroyRef,
  ElementRef,
  inject,
  Injectable,
  Injector,
} from '@angular/core';

import { getSystemMetrics, onSystemMetrics } from '@/app/lib/tauri/metrics';
import { setMonitorMini, showMonitorWindow, syncMonitorWindowSize } from '@/app/lib/tauri/monitor';
import { loadAppSession, onAppSessionChanged } from '@/app/lib/tauri/session';

import { MonitorStore } from './monitor.store';

interface ShellSize {
  width: number;
  height: number;
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * 监视浮窗编排：首屏对齐尺寸后显示、迷你切换、会话与指标事件订阅。
 * 与 `MonitorPage` 同生命周期（providers）。
 */
@Injectable()
export class MonitorLifecycleService {
  private readonly monitor = inject(MonitorStore);
  private readonly injector = inject(Injector);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** 最近一次成功写入 OS 窗的尺寸 */
  private syncedSize: ShellSize | undefined;

  constructor() {
    void this.boot().catch((err: unknown) => this.reportError(err));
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

  private async boot(): Promise<void> {
    await this.showInitialWindow();
    this.subscribe();
  }

  /** 拉首屏数据 → 对齐尺寸 → 显示窗口；拉取失败写 error 照常显示 */
  private async showInitialWindow(): Promise<void> {
    try {
      const session = await loadAppSession();
      this.monitor.setMini(session.monitor.mini);
      this.monitor.setMetrics(await getSystemMetrics());
    } catch (err) {
      this.reportError(err);
    }
    await this.applyWindowSize();
    await showMonitorWindow();
  }

  /** 注册指标与会话事件订阅，销毁时解绑 */
  private subscribe(): void {
    const metricsSub = onSystemMetrics((metrics) => {
      this.monitor.setMetrics(metrics);
      void this.applyWindowSize();
    });
    const sessionSub = onAppSessionChanged((session) => {
      if (session.monitor.mini === this.monitor.mini()) {
        return;
      }
      this.monitor.setMini(session.monitor.mini);
      void this.applyWindowSize();
    });
    this.destroyRef.onDestroy(() => {
      void Promise.all([metricsSub, sessionSub]).then(([unlistenMetrics, unlistenSession]) => {
        unlistenMetrics();
        unlistenSession();
      });
    });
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
}
