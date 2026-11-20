import { describe, expect, it } from 'vitest';
import { recentEvents } from './recap';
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
const now = '2026-11-21T12:00:00.000Z';

describe('recent events', () => {
  it('includes events after the last visit through the current visit', () => {
    const events = [
      event('2026-11-20T12:00:00.000Z'),
      event('2026-11-20T12:00:00.001Z'),
      event(now),
      event('2026-11-21T12:00:00.001Z'),
    ];
    expect(recentEvents(events, '2026-11-20T12:00:00.000Z', now)).toEqual(
      events.slice(1, 3),
    );
  });
  it('uses the last 24 hours on the first visit', () => {
    const events = [
      event('2026-11-20T11:59:59.999Z'),
      event('2026-11-20T12:00:00.000Z'),
      event(now),
    ];
    expect(recentEvents(events, null, now)).toEqual(events.slice(1));
  });
  it('returns no events when none fall within the interval', () => {
    expect(recentEvents([event('2026-11-19T12:00:00Z')], null, now)).toEqual(
      [],
    );
  });
});
