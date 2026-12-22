import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ClipboardEntry } from '@/app/types/clipboard';
import { filterClipboardEntries, formatClipboardTime } from '@/app/utils/clipboard';

const entries: ClipboardEntry[] = [
  { id: 1, text: 'Hello World', createdAt: 1 },
  { id: 2, text: 'git status', createdAt: 2 },
  { id: 3, text: '你好，世界', createdAt: 3 },
];

describe('filterClipboardEntries', () => {
  it('returns all entries for empty query', () => {
    assert.deepEqual(filterClipboardEntries(entries, ''), entries);
    assert.deepEqual(filterClipboardEntries(entries, '   '), entries);
  });

  it('matches case-insensitively', () => {
    assert.deepEqual(filterClipboardEntries(entries, 'hello'), [entries[0]]);
    assert.deepEqual(filterClipboardEntries(entries, 'GIT'), [entries[1]]);
  });

  it('supports CJK and returns empty when nothing matches', () => {
    assert.deepEqual(filterClipboardEntries(entries, '世界'), [entries[2]]);
    assert.deepEqual(filterClipboardEntries(entries, 'missing'), []);
  });

  it('does not mutate the input array', () => {
    const result = filterClipboardEntries(entries, '');
    result.pop();
    assert.equal(entries.length, 3);
  });
});

describe('formatClipboardTime', () => {
  const now = new Date(2026, 11, 22, 18, 30).getTime();

  it('shows HH:mm for today', () => {
    const timestamp = new Date(2026, 11, 22, 9, 5).getTime();
    assert.equal(formatClipboardTime(timestamp, now), '09:05');
  });

  it('shows MM-DD HH:mm for other days', () => {
    const timestamp = new Date(2026, 11, 21, 23, 59).getTime();
    assert.equal(formatClipboardTime(timestamp, now), '12-21 23:59');
  });
});
