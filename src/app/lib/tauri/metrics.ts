import { invoke } from '@tauri-apps/api/core';
import type { UnlistenFn } from '@tauri-apps/api/event';
import { listen } from '@tauri-apps/api/event';

const EVENT_MONITOR_METRICS = 'monitor-metrics';

export interface TemperatureMetric {
  label: string;
  celsius: number;
}

export interface SystemMetrics {
  cpuPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  networkRxBytesPerSec: number;
  networkTxBytesPerSec: number;
  temperatures: TemperatureMetric[];
}

/** 拉取整机监视快照（CPU / 内存 / 合计网速 / 温度） */
export async function getSystemMetrics(): Promise<SystemMetrics> {
  return invoke<SystemMetrics>('get_system_metrics');
}

/** 订阅 Rust 推送的整机监视快照 */
export async function onSystemMetrics(
  handler: (metrics: SystemMetrics) => void,
): Promise<UnlistenFn> {
  return listen<SystemMetrics>(EVENT_MONITOR_METRICS, (event) => {
    handler(event.payload);
  });
}
