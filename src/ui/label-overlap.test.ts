import { describe, expect, it } from 'vitest';
import { overlapsFixedUi } from './label-overlap';

describe('overlapsFixedUi', () => {
  const label = { left: 90, top: 80, right: 130, bottom: 100 };

  it('detects partial overlap with any fixed UI rectangle', () => {
    expect(
      overlapsFixedUi(label, [
        { left: 0, top: 0, right: 20, bottom: 20 },
        { left: 120, top: 90, right: 160, bottom: 120 },
      ]),
    ).toBe(true);
  });

  it('does not count touching edges or separated rectangles', () => {
    expect(
      overlapsFixedUi(label, [
        { left: 130, top: 80, right: 150, bottom: 100 },
        { left: 90, top: 100, right: 130, bottom: 120 },
      ]),
    ).toBe(false);
  });

  it('ignores empty UI rectangles', () => {
    expect(
      overlapsFixedUi(label, [{ left: 100, top: 90, right: 100, bottom: 100 }]),
    ).toBe(false);
  });
});
