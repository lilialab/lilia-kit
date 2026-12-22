import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CLIPBOARD_HOTKEY_PRESETS,
  formatAccelDisplay,
  HOTKEY_PRESETS,
} from '@/app/shared/hotkey-format';
import { AppPlatform } from '@/app/types/appSettings';

describe('HOTKEY_PRESETS', () => {
  it('contains no empty accel', () => {
    assert.ok(HOTKEY_PRESETS.length > 0);
    assert.ok(HOTKEY_PRESETS.every((accel) => accel.length > 0));
  });

  it('clipboard presets include default Ctrl+Alt+C and no empty accel', () => {
    assert.ok(CLIPBOARD_HOTKEY_PRESETS.includes('Control+Alt+C'));
    assert.ok(CLIPBOARD_HOTKEY_PRESETS.every((accel) => accel.length > 0));
  });
});

describe('formatAccelDisplay', () => {
  it('formats win and mac', () => {
    assert.equal(
      formatAccelDisplay('Control+Alt+M', AppPlatform.Win),
      'Ctrl+Alt+M',
    );
    assert.equal(
      formatAccelDisplay('Control+Alt+M', AppPlatform.Mac),
      '⌃⌥M',
    );
    assert.equal(
      formatAccelDisplay('Control+Shift+Period', AppPlatform.Win),
      'Ctrl+Shift+.',
    );
    assert.equal(formatAccelDisplay('', AppPlatform.Win), '');
  });
});
