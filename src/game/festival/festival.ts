import type { VillageEvent } from '../../shared/events';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
export type FestivalLedger = {
  seen: string[];
  lastFestivalAt: string | null;
  count: number;
};
export type ActiveFestival = { endsAt: number; keyword: string };
export type FestivalResult =
  | { kind: 'none' | 'missing-plaza' }
  | { kind: 'started' | 'extended'; active: ActiveFestival };
const key = (island: string) => `commit-village-festival:${island}`;
export const createLedger = (): FestivalLedger => ({
  seen: [],
  lastFestivalAt: null,
  count: 0,
});
export function loadFestival(
  storage: StorageLike | undefined,
  island: string,
  events: readonly VillageEvent[],
): FestivalLedger {
  try {
    const raw = storage?.getItem(key(island));
    if (raw) {
      const value: unknown = JSON.parse(raw);
      if (
        typeof value === 'object' &&
        value !== null &&
        'seen' in value &&
        Array.isArray(value.seen) &&
        value.seen.every((id: unknown) => typeof id === 'string') &&
        'count' in value &&
        typeof value.count === 'number' &&
        Number.isInteger(value.count) &&
        value.count >= 0 &&
        'lastFestivalAt' in value &&
        (value.lastFestivalAt === null ||
          typeof value.lastFestivalAt === 'string')
      )
        return {
          seen: value.seen,
          count: value.count,
          lastFestivalAt: value.lastFestivalAt,
        };
    }
  } catch {
    /* initialize an invalid or unavailable ledger */
  }
  return {
    ...createLedger(),
    seen: events
      .filter((event) => event.tags.includes('merge'))
      .map((event) => event.id),
  };
}
export function saveFestival(
  storage: StorageLike | undefined,
  island: string,
  ledger: FestivalLedger,
): void {
  try {
    storage?.setItem(key(island), JSON.stringify(ledger));
  } catch {
    /* optional storage */
  }
}
export function receiveMerges(
  ledger: FestivalLedger,
  events: readonly VillageEvent[],
  plazaComplete: boolean,
  now: number,
  active: ActiveFestival | null,
): FestivalResult {
  const ids = new Set(ledger.seen);
  const fresh = events.filter((event) => {
    if (!event.tags.includes('merge') || ids.has(event.id)) return false;
    ids.add(event.id);
    ledger.seen.push(event.id);
    return true;
  });
  if (!fresh.length) return { kind: 'none' };
  if (!plazaComplete) return { kind: 'missing-plaza' };
  const latest = fresh.reduce((a, b) => (a.at >= b.at ? a : b));
  const running = expireFestival(active, now);
  if (!running) {
    ledger.count++;
    ledger.lastFestivalAt = new Date(now).toISOString();
  }
  return {
    kind: running ? 'extended' : 'started',
    active: { endsAt: now + 60000, keyword: latest.keyword },
  };
}
export function expireFestival(
  active: ActiveFestival | null,
  now: number,
): ActiveFestival | null {
  return active && now < active.endsAt ? active : null;
}
