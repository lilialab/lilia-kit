import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

import { AppSettingsStore } from '@/app/features/main/app-settings.store';
import {
  Appearance,
  type AppearancePreference,
  type GeneralSettings,
  LocalePreference,
  type LocalePreference as LocalePreferenceId,
} from '@/app/types/appSettings';

const LOCALE_OPTIONS: {
  value: LocalePreferenceId;
  labelKey: string;
  hintKey: string;
}[] = [
  {
    value: LocalePreference.System,
    labelKey: 'general.locale.system',
    hintKey: 'general.locale.systemHint',
  },
  {
    value: LocalePreference.Zh,
    labelKey: 'general.locale.zh',
    hintKey: 'general.locale.zhHint',
  },
  {
    value: LocalePreference.En,
    labelKey: 'general.locale.en',
    hintKey: 'general.locale.enHint',
  },
];

const APPEARANCE_OPTIONS: {
  value: AppearancePreference;
  labelKey: string;
  hintKey: string;
}[] = [
  {
    value: Appearance.System,
    labelKey: 'general.appearance.system',
    hintKey: 'general.appearance.systemHint',
  },
  {
    value: Appearance.Latte,
    labelKey: 'general.appearance.latte',
    hintKey: 'general.appearance.latteHint',
  },
  {
    value: Appearance.Mocha,
    labelKey: 'general.appearance.mocha',
    hintKey: 'general.appearance.mochaHint',
  },
];

/** 主窗右侧：通用设置 */
@Component({
  selector: 'app-general-settings',
  templateUrl: './general-settings.html',
  imports: [FormsModule, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneralSettingsPanel {
  readonly appSettings = inject(AppSettingsStore);
  readonly localeOptions = LOCALE_OPTIONS;
  readonly appearanceOptions = APPEARANCE_OPTIONS;

  patch<K extends keyof GeneralSettings>(key: K, value: GeneralSettings[K]): void {
    this.appSettings.patchTool('general', key, value);
  }
}
