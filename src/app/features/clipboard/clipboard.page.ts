import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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

/** 剪贴板历史面板：搜索、点条目展开并全选、删除/清空；不写剪贴板 */
@Component({
  selector: 'app-clipboard-page',
  templateUrl: './clipboard.page.html',
  providers: [ClipboardStore],
  imports: [ClipboardItem, FormsModule, LucideSearch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-screen w-screen' },
})
export class ClipboardPage {
  readonly clipboard = inject(ClipboardStore);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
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
    afterNextRender(() => this.selectExpandedText(), { injector: this.injector });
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

  /** 更新列表并用 FLIP 平滑行位移 */
  private applyEntries(entries: ClipboardEntry[]): void {
    const offsets = this.entryOffsets();
    this.clipboard.setEntries(entries);
    afterNextRender(() => this.animateMoves(offsets), { injector: this.injector });
  }

  private entryOffsets(): Map<number, number> {
    const offsets = new Map<number, number>();
    for (const el of this.hostEl.nativeElement.querySelectorAll<HTMLElement>('[data-entry-id]')) {
      offsets.set(Number(el.getAttribute('data-entry-id')), el.offsetTop);
    }
    return offsets;
  }

  private animateMoves(offsets: Map<number, number>): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    for (const el of this.hostEl.nativeElement.querySelectorAll<HTMLElement>('[data-entry-id]')) {
      const before = offsets.get(Number(el.getAttribute('data-entry-id')));
      if (before === undefined) {
        continue;
      }
      const delta = before - el.offsetTop;
      if (Math.abs(delta) < 1) {
        continue;
      }
      el.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
        duration: 180,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    }
  }

  /** 选中当前展开条目的全文，用户自行按 Ctrl+C 复制 */
  private selectExpandedText(): void {
    const el = this.hostEl.nativeElement.querySelector<HTMLElement>('[data-entry-text]');
    if (!el) {
      return;
    }
    const selection = window.getSelection();
    if (!selection) {
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
    el.scrollIntoView({ block: 'nearest' });
  }

  private reportError(err: unknown): void {
    this.clipboard.setError(errorText(err));
  }
}
