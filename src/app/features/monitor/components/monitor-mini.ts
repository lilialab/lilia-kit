import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideCpu, LucideMemoryStick, LucideNetwork, LucideThermometer } from '@lucide/angular';

import { metricToneCss, temperatureTone, utilizationTone } from '@/app/utils/metric-tone';
import { isMegaRate } from '@/app/utils/net-rate';

import { MonitorStore } from '../monitor.store';

const ICON_SIZE = 14;

/** 迷你态横排：CPU / 内存 / 网速；有温度读数时再显示温度 */
@Component({
  selector: 'app-monitor-mini',
  templateUrl: './monitor-mini.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [LucideCpu, LucideMemoryStick, LucideNetwork, LucideThermometer],
})
export class MonitorMini {
  readonly iconSize = ICON_SIZE;

  readonly monitor = inject(MonitorStore);

  readonly cpuColor = computed(() => metricToneCss(utilizationTone(this.monitor.cpuPercent())));
  readonly memoryColor = computed(() =>
    metricToneCss(utilizationTone(this.monitor.memoryPercent()))
  );
  readonly netColor = computed(() => {
    const m = this.monitor.metrics();
    const active = m !== null
      && (isMegaRate(m.networkRxBytesPerSec) || isMegaRate(m.networkTxBytesPerSec));
    return active ? 'var(--app-net-mega)' : 'var(--app-muted)';
  });
  readonly tempColor = computed(() => {
    const item = this.monitor.hottest();
    return item ? metricToneCss(temperatureTone(item.celsius)) : 'var(--app-muted)';
  });
}
