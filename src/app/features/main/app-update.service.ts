import { DestroyRef, inject, Injectable, signal } from '@angular/core';

import { AppEnvStore } from '@/app/app-env.store';
import { type AppUpdateResult, checkAppUpdate } from '@/app/lib/app-update';
import { openExternalUrl } from '@/app/lib/tauri/opener';

const AUTO_CHECK_DELAY_MS = 2500;

export interface AvailableAppUpdate {
  latestVersion: string;
  releaseUrl: string;
}

export type UpdateNotice =
  | { status: 'up-to-date'; version: string }
  | { status: 'unavailable'; reason: string };

/**
 * 启动后自动检查更新；设置页可手动检查。
 * 自动检查失败静默；有新版本时由设置页页脚展示入口。
 */
@Injectable()
export class AppUpdateService {
  private readonly appEnv = inject(AppEnvStore);
  private readonly destroyRef = inject(DestroyRef);
  private autoStarted = false;

  /** 已知可用更新；有值时页脚展示下载入口 */
  readonly available = signal<AvailableAppUpdate | null>(null);
  /** 手动检查进行中 */
  readonly checking = signal(false);
  /** 手动检查结果（自动检查不写） */
  readonly notice = signal<UpdateNotice | null>(null);

  /** 主窗初始化时调用一次，延迟自动检查 */
  startAutoCheck(): void {
    if (this.autoStarted) {
      return;
    }
    this.autoStarted = true;
    const timer = window.setTimeout(() => {
      void this.checkAuto();
    }, AUTO_CHECK_DELAY_MS);
    this.destroyRef.onDestroy(() => {
      window.clearTimeout(timer);
    });
  }

  /** 手动检查：展示更新入口或结果 */
  checkForUpdates(): void {
    void this.checkManual();
  }

  /** 打开已知新版本的下载页 */
  openAvailableUpdate(): void {
    const pending = this.available();
    if (pending !== null) {
      void openExternalUrl(pending.releaseUrl);
    }
  }

  private async checkAuto(): Promise<void> {
    this.syncAvailable(await this.queryUpdate());
  }

  private async checkManual(): Promise<void> {
    if (this.checking()) {
      return;
    }
    this.checking.set(true);
    this.notice.set(null);
    try {
      const result = await this.queryUpdate();
      this.syncAvailable(result);
      if (result.status === 'up-to-date') {
        this.notice.set({ status: 'up-to-date', version: result.currentVersion });
      } else if (result.status === 'unavailable') {
        this.notice.set(result);
      }
    } finally {
      this.checking.set(false);
    }
  }

  private async queryUpdate(): Promise<AppUpdateResult> {
    const currentVersion = await this.appEnv.loadVersion();
    if (currentVersion === null) {
      return { status: 'unavailable', reason: 'version unavailable' };
    }
    return checkAppUpdate(currentVersion);
  }

  /** 有更新 → 展示入口；已最新 → 清掉入口；不可用不动 */
  private syncAvailable(result: AppUpdateResult): void {
    if (result.status === 'update-available') {
      this.available.set({
        latestVersion: result.latestVersion,
        releaseUrl: result.releaseUrl,
      });
      this.notice.set(null);
      return;
    }
    if (result.status === 'up-to-date') {
      this.available.set(null);
    }
  }
}
