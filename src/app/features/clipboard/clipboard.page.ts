import type { ElementRef } from '@angular/core';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideSearch } from '@lucide/angular';

import {
  clearClipboardHistory,
  deleteClipboardEntry,
  hideClipboardPanel,
  loadClipboardHistory,
  onClipboardHistoryChanged,
  onClipboardPanelShown,
} from '@/app/lib/tauri/clipboard';
import type { ClipboardEntry } from '@/app/types/clipboard';

import { ClipboardStore } from './clipboard.store';
import { ClipboardItem } from './components/clipboard-item';

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** 剪贴板历史面板：搜索、点条目展开全文、删除/清空；不写剪贴板 */
@Component({
  selector: 'app-clipboard-page',
  templateUrl: './clipboard.page.html',
  styleUrl: './clipboard.page.css',
  providers: [ClipboardStore],
  imports: [ClipboardItem, FormsModule, LucideSearch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-screen w-screen',
    '(window:keydown.escape)': 'hide()',
  },
})
export class ClipboardPage {
  readonly clipboard = inject(ClipboardStore);
  private readonly injector = inject(Injector);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  constructor() {
    const destroyRef = inject(DestroyRef);

    void this.refresh();

    void onClipboardHistoryChanged((entries) => this.applyEntries(entries))
      .then((unlisten) => destroyRef.onDestroy(unlisten));
    void onClipboardPanelShown(() => this.onPanelShown())
      .then((unlisten) => destroyRef.onDestroy(unlisten));

    // 首次建窗时 shown 事件可能早于监听注册，开场自行聚焦搜索框
    afterNextRender(() => this.searchInput()?.nativeElement.focus(), { injector: this.injector });
  }

  select(entry: ClipboardEntry): void {
    if (this.clipboard.expandedId() === entry.id) {
      return;
    }
    this.clipboard.setExpanded(entry.id);
  }

  remove(id: number): void {
    void deleteClipboardEntry(id)
      .then((entries) => this.applyEntries(entries))
      .catch((err: unknown) => this.reportError(err));
  }

  clear(): void {
    void clearClipboardHistory()
      .then((entries) => this.applyEntries(entries))
      .catch((err: unknown) => this.reportError(err));
  }

  hide(): void {
    void hideClipboardPanel().catch((err: unknown) => this.reportError(err));
  }

  private onPanelShown(): void {
    this.clipboard.resetPanel();
    void this.refresh();
    afterNextRender(
      () => {
        const input = this.searchInput()?.nativeElement;
        input?.focus();
        input?.select();
      },
      { injector: this.injector },
    );
  }

  private refresh(): Promise<void> {
    return loadClipboardHistory()
      .then((entries) => this.applyEntries(entries))
      .catch((err: unknown) => this.reportError(err));
  }

  private applyEntries(entries: ClipboardEntry[]): void {
    this.clipboard.setEntries(entries);
  }

  private reportError(err: unknown): void {
    this.clipboard.setError(errorText(err));
  }
}
