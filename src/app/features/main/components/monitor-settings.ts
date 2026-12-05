import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

import { AppSettingsStore } from '@/app/features/main/app-settings.store';
import { HotkeyPreset } from '@/app/shared/hotkey-preset';
import type { MonitorSettings } from '@/app/types/appSettings';

/** 主窗右侧：监视器工具配置 */
@Component({
  selector: 'app-monitor-settings',
  templateUrl: './monitor-settings.html',
  imports: [FormsModule, HotkeyPreset, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorSettingsPanel {
  readonly appSettings = inject(AppSettingsStore);

  patch<K extends keyof MonitorSettings>(key: K, value: MonitorSettings[K]): void {
    this.appSettings.patchTool('monitor', key, value);
  }
}
