import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import type { ClipboardEntry } from '@/app/types/clipboard';
import { filterClipboardEntries } from '@/app/utils/clipboard';

interface ClipboardState {
  entries: ClipboardEntry[];
  query: string;
  expandedId: number | null;
  error: string | null;
}

/**
 * 剪贴板历史面板状态。
 * 由 `ClipboardPage` `providers` 提供，勿挂 root。
 */
export const ClipboardStore = signalStore(
  withState<ClipboardState>({
    entries: [],
    query: '',
    expandedId: null,
    error: null,
  }),
  withComputed(({ entries, query }) => ({
    filteredEntries: computed(() => filterClipboardEntries(entries(), query())),
    hasQuery: computed(() => query().trim().length > 0),
  })),
  withMethods((store) => ({
    setEntries(entries: ClipboardEntry[]): void {
      const expandedId = store.expandedId();
      const keepExpanded = expandedId !== null && entries.some((entry) => entry.id === expandedId);
      patchState(store, {
        entries,
        error: null,
        expandedId: keepExpanded ? expandedId : null,
      });
    },
    setQuery(query: string): void {
      patchState(store, { query, expandedId: null });
    },
    setExpanded(expandedId: number | null): void {
      patchState(store, { expandedId });
    },
    setError(error: string): void {
      patchState(store, { error });
    },
    resetPanel(): void {
      patchState(store, { query: '', expandedId: null });
    },
  })),
);
