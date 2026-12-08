import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatRate, isMegaRate } from '@/app/utils/net-rate';

describe('formatRate', () => {
  it('switches unit at 1K and 1M', () => {
    assert.equal(formatRate(0), '0B');
    assert.equal(formatRate(999), '999B');
    assert.equal(formatRate(1024), '1K');
    assert.equal(formatRate(1536), '2K');
    assert.equal(formatRate(1024 ** 2), '1.0M');
    assert.equal(formatRate(1024 ** 2 * 2.5), '2.5M');
  });
});

describe('isMegaRate', () => {
  it('is true from 1M/s up', () => {
    assert.equal(isMegaRate(1024 ** 2 - 1), false);
    assert.equal(isMegaRate(1024 ** 2), true);
  });
});
