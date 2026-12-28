import { Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { AppEnvStore } from '@/app/app-env.store';
import type { SettingsSectionId } from '@/app/types/appSettings';

import { AppSettingsStore } from './app-settings.store';
import { AppUpdateService } from './app-update.service';
import { ClipboardSettingsPanel } from './components/clipboard-settings';
import { GeneralSettingsPanel } from './components/general-settings';
import { MonitorSettingsPanel } from './components/monitor-settings';

@Component({
  selector: 'app-main-page',
  templateUrl: './main.page.html',
  providers: [AppSettingsStore, AppUpdateService],
  imports: [ClipboardSettingsPanel, GeneralSettingsPanel, MonitorSettingsPanel, TranslocoPipe],
})
export class MainPage {
  readonly appEnv = inject(AppEnvStore);
  readonly appSettings = inject(AppSettingsStore);
  readonly appUpdate = inject(AppUpdateService);
  readonly section = signal<SettingsSectionId>('general');

  constructor() {
    this.appUpdate.startAutoCheck();
  }

  selectSection(id: SettingsSectionId): void {
    this.section.set(id);
  }
}
