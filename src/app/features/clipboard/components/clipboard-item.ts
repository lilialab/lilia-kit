import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideTrash } from '@lucide/angular';

import type { ClipboardEntry } from '@/app/types/clipboard';
import { formatClipboardTime } from '@/app/utils/clipboard';

/** 剪贴板历史单条：折叠预览两行；展开显示全文供选中复制 */
@Component({
  selector: 'app-clipboard-item',
  templateUrl: './clipboard-item.html',
  imports: [LucideTrash, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class ClipboardItem {
  readonly entry = input.required<ClipboardEntry>();
  readonly expanded = input(false);
  readonly pick = output<void>();
  readonly remove = output<void>();
  readonly time = computed(() => formatClipboardTime(this.entry().createdAt));

  private readonly entryBox = viewChild<ElementRef<HTMLElement>>('entryBox');
  private lastHeight: number | undefined;
  private animation: Animation | undefined;

  constructor() {
    afterRenderEffect(() => {
      this.expanded();
      const el = this.entryBox()?.nativeElement;
      if (!el) {
        return;
      }
      this.animation?.cancel();
      const height = el.offsetHeight;
      const previous = this.lastHeight;
      this.lastHeight = height;
      if (previous === undefined || previous === height) {
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      this.animation = el.animate([{ height: `${previous}px` }, { height: `${height}px` }], {
        duration: 200,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    });
  }

  onPick(): void {
    if (this.expanded()) {
      return;
    }
    this.pick.emit();
  }

  onSelectAll(event: MouseEvent): void {
    const el = event.currentTarget;
    if (!(el instanceof HTMLElement)) {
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
  }

  onRemove(event: Event): void {
    event.stopPropagation();
    this.remove.emit();
  }
}
