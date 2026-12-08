import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import type { SystemMetrics, TemperatureMetric } from '@/app/lib/tauri/metrics';

interface MonitorState {
  /** 逻辑显现：驱动淡入淡出；首屏先透明再淡入 */
  revealed: boolean;
  /** 迷你态：浮窗只留图标 */
  mini: boolean;
  /** 迷你 ↔ 完整切换中：整窗淡出，遮住换布局与改窗尺寸 */
  switching: boolean;
  metrics: SystemMetrics | null;
  error: string | null;
}

/**
 * 监视浮窗状态。
 * 由 `MonitorPage` `providers` 提供，勿挂 root；编排见 `MonitorLifecycleService`。
 */
export const MonitorStore = signalStore(
  withState<MonitorState>({
    revealed: false,
    mini: false,
    switching: false,
    metrics: null,
    error: null,
  }),
  withComputed(({ metrics }) => {
    const hottest = computed((): TemperatureMetric | null => {
      let best: TemperatureMetric | null = null;
      for (const item of metrics()?.temperatures ?? []) {
        if (!best || item.celsius > best.celsius) {
          best = item;
        }
      }
      return best;
    });

    return {
      cpuPercent: computed(() => metrics()?.cpuPercent ?? 0),
      memoryPercent: computed(() => {
        const m = metrics();
        if (!m) {
          return 0;
        }
        return m.memoryTotalBytes === 0 ? 0 : (m.memoryUsedBytes / m.memoryTotalBytes) * 100;
      }),
      /** 当前最高温度传感器；无读数时为 null */
      hottest,
      hasTemperature: computed(() => hottest() !== null),
    };
  }),
  withMethods((store) => ({
    setRevealed(revealed: boolean): void {
      patchState(store, { revealed });
    },
    setMini(mini: boolean): void {
      patchState(store, { mini });
    },
    setSwitching(switching: boolean): void {
      patchState(store, { switching });
    },
    /** 尺寸对齐后落定迷你态并结束切换动画 */
    finishMiniSwitch(mini: boolean): void {
      patchState(store, { mini, switching: false });
    },
    setMetrics(metrics: SystemMetrics): void {
      patchState(store, { metrics, error: null });
    },
    setError(error: string): void {
      patchState(store, { error });
    },
  })),
);
