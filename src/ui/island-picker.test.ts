import { describe, expect, it } from 'vitest';
import {
  countRecentCommits,
  movePickerIndex,
  canSwitchIsland,
} from './island-picker';

describe('island picker logic', () => {
  it('counts only events in the preceding 30 days through now', () => {
    const now = Date.parse('2026-11-28T12:00:00Z');
    expect(
      countRecentCommits(
        [
          { at: '2026-10-29T12:00:00Z' },
          { at: '2026-10-29T11:59:59Z' },
          { at: '2026-11-28T12:00:00Z' },
          { at: '2026-11-29T00:00:00Z' },
          { at: 'invalid' },
        ],
        now,
      ),
    ).toBe(2);
  });
  it('wraps arrow navigation and supports Home and End', () => {
    expect(movePickerIndex(0, 4, 'ArrowUp')).toBe(3);
    expect(movePickerIndex(3, 4, 'ArrowDown')).toBe(0);
    expect(movePickerIndex(2, 4, 'Home')).toBe(0);
    expect(movePickerIndex(2, 4, 'End')).toBe(3);
    expect(movePickerIndex(0, 0, 'End')).toBe(0);
  });
});

describe('canSwitchIsland', () => {
  const clear = {
    placement: false,
    construction: false,
    dialog: false,
    recap: false,
    onboarding: false,
  };
  it('allows switching when no blocking UI is open', () => {
    expect(canSwitchIsland(clear)).toBe(true);
  });
  it.each([
    'placement',
    'construction',
    'dialog',
    'recap',
    'onboarding',
  ] as const)('blocks switching during %s', (key) => {
    expect(canSwitchIsland({ ...clear, [key]: true })).toBe(false);
  });
});
