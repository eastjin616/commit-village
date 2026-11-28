import { describe, expect, it } from 'vitest';
import { owlEvent } from './owl';
import type { VillageEvent } from '../shared/events';
const event = (at: string): VillageEvent => ({
  id: at,
  at,
  type: 'feat',
  tags: [],
  message: '',
  keyword: '',
  added: 0,
  deleted: 0,
  files: 0,
});
describe('owl visitor', () => {
  it('requires a recent local early morning commit and a dark sky', () => {
    const now = new Date(2026, 10, 28, 3);
    const early = event(new Date(2026, 10, 27, 2, 30).toISOString());
    expect(owlEvent([early], now, true)).toEqual(early);
    expect(owlEvent([early], now, false)).toBeNull();
    expect(
      owlEvent([event(new Date(2026, 10, 20, 3).toISOString())], now, true),
    ).toBeNull();
    expect(
      owlEvent([event(new Date(2026, 10, 27, 5).toISOString())], now, true),
    ).toBeNull();
    expect(
      owlEvent([event(new Date(2026, 10, 29, 3).toISOString())], now, true),
    ).toBeNull();
  });
});
