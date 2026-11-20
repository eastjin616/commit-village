import { describe, expect, it } from 'vitest';
import { resourceLines, missingResources } from './construction-format';

describe('construction card resources', () => {
  it('shows only resources in the cost, including zero balance', () => {
    expect(
      resourceLines(
        { wood: 10, stone: 3, books: 0 },
        { wood: 6, stone: 0, books: 99 },
      ),
    ).toEqual({ cost: '목재 10 · 돌 3', balance: '목재 6 · 돌 0' });
  });
  it('describes every missing resource and no sufficient resource', () => {
    expect(
      missingResources(
        { wood: 10, stone: 3, books: 0 },
        { wood: 6, stone: 1, books: 0 },
      ),
    ).toBe('목재 4개 더 필요 · 돌 2개 더 필요');
    expect(
      missingResources(
        { wood: 1, stone: 0, books: 0 },
        { wood: 1, stone: 0, books: 0 },
      ),
    ).toBeNull();
  });
});
