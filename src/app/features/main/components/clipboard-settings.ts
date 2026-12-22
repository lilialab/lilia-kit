import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

import { AppSettingsStore } from '@/app/features/main/app-settings.store';
import { CLIPBOARD_HOTKEY_PRESETS } from '@/app/shared/hotkey-format';
import { HotkeyPreset } from '@/app/shared/hotkey-preset';
import type { ClipboardSettings } from '@/app/types/appSettings';

/** 主窗右侧：剪贴板历史工具配置 */
@Component({
  selector: 'app-clipboard-settings',
  templateUrl: './clipboard-settings.html',
  imports: [FormsModule, HotkeyPreset, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClipboardSettingsPanel {
  readonly appSettings = inject(AppSettingsStore);
  readonly hotkeyPresets = CLIPBOARD_HOTKEY_PRESETS;

  patch<K extends keyof ClipboardSettings>(key: K, value: ClipboardSettings[K]): void {
    this.appSettings.patchTool('clipboard', key, value);
  }

  patchMaxEntries(value: number | null): void {
    const parsed = Math.floor(Number(value));
    if (!Number.isFinite(parsed)) {
      return;
    }
    this.patch('maxEntries', Math.max(1, parsed));
  }
}
