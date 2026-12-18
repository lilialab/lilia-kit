import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideCpu, LucideMemoryStick } from '@lucide/angular';

import { MonitorStore } from '../monitor.store';
import { MonitorMetricBar } from './monitor-metric-bar';
import { MonitorNetTemp } from './monitor-net-temp';

const ICON_SIZE = 14;

/** 完整态：进度条 + 网速 / 温度；错误与加载文案也在此 */
@Component({
  selector: 'app-monitor-full',
  templateUrl: './monitor-full.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [MonitorMetricBar, MonitorNetTemp, LucideCpu, LucideMemoryStick, TranslocoPipe],
})
export class MonitorFull {
  readonly iconSize = ICON_SIZE;
  readonly monitor = inject(MonitorStore);
}
