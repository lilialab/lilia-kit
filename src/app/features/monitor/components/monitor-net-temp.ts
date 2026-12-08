import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LucideArrowDown, LucideArrowUp, LucideNetwork, LucideThermometer } from '@lucide/angular';

import { metricToneCss, temperatureTone } from '@/app/utils/metric-tone';
import { formatRate, isMegaRate } from '@/app/utils/net-rate';

import { MonitorStore } from '../monitor.store';

const CATEGORY_ICON_SIZE = 14;
const RATE_ICON_SIZE = 12;

@Component({
  selector: 'app-monitor-net-temp',
  templateUrl: './monitor-net-temp.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideNetwork, LucideThermometer, LucideArrowDown, LucideArrowUp],
})
export class MonitorNetTemp {
  readonly categoryIconSize = CATEGORY_ICON_SIZE;
  readonly rateIconSize = RATE_ICON_SIZE;

  readonly monitor = inject(MonitorStore);

  readonly rxBytesPerSec = input.required<number>();
  readonly txBytesPerSec = input.required<number>();

  readonly rxLabel = computed(() => formatRate(this.rxBytesPerSec()));
  readonly txLabel = computed(() => formatRate(this.txBytesPerSec()));
  readonly rxMega = computed(() => isMegaRate(this.rxBytesPerSec()));
  readonly txMega = computed(() => isMegaRate(this.txBytesPerSec()));

  readonly tempLabel = computed(() => {
    const item = this.monitor.hottest();
    return item ? `${item.celsius.toFixed(0)}°` : '';
  });

  readonly tempColor = computed(() => {
    const item = this.monitor.hottest();
    return item ? metricToneCss(temperatureTone(item.celsius)) : 'var(--app-muted)';
  });
}
