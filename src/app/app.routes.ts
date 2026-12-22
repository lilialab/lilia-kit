import type { CanMatchFn, Routes } from '@angular/router';

import { ClipboardPage } from './features/clipboard/clipboard.page';
import { MainPage } from './features/main/main.page';
import { MonitorPage } from './features/monitor/monitor.page';
import { getCurrentWindowLabel } from './lib/tauri/window';

function matchLabel(label: string): CanMatchFn {
  return () => getCurrentWindowLabel() === label;
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', canMatch: [matchLabel('main')], component: MainPage },
  { path: '', pathMatch: 'full', canMatch: [matchLabel('monitor')], component: MonitorPage },
  { path: '', pathMatch: 'full', canMatch: [matchLabel('clipboard')], component: ClipboardPage },
];
