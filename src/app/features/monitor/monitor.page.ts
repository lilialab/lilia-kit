import { Component, inject } from '@angular/core';

import { MonitorFull } from './components/monitor-full';
import { MonitorMini } from './components/monitor-mini';
import { MonitorStore } from './monitor.store';
import { MonitorLifecycleService } from './monitor-lifecycle.service';

@Component({
  selector: 'app-monitor-page',
  templateUrl: './monitor.page.html',
  imports: [MonitorFull, MonitorMini],
  providers: [MonitorStore, MonitorLifecycleService],
})
export class MonitorPage {
  readonly monitor = inject(MonitorStore);
  /** 与页面同生命周期；注入即启动编排 */
  readonly monitorLifecycle = inject(MonitorLifecycleService);
}
