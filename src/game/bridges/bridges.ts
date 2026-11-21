import { safeText } from '../dialogue';

export type Pair = { days: string[]; announced: boolean; completedAt?: string };
export type Ledger = { version: 1; pairs: Record<string, Pair> };
type IslandDates = { name: string; events: readonly { at: string }[] };
const empty = (): Ledger => ({ version: 1, pairs: {} });
export const pairKey = (a: string, b: string): string =>
  JSON.stringify([a, b].sort());
function localDay(value: string): string {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function sharedDays(
  a: readonly string[],
  b: readonly string[],
): string[] {
  const days = new Set(
    a.filter((x) => Number.isFinite(Date.parse(x))).map(localDay),
  );
  return [
    ...new Set(
      b
        .filter((x) => Number.isFinite(Date.parse(x)))
        .map(localDay)
        .filter((x) => days.has(x)),
    ),
  ].sort();
}
export function updateLedger(
  ledger: Ledger,
  islands: readonly IslandDates[],
  now = new Date().toISOString(),
): Ledger {
  const pairs = { ...ledger.pairs };
  for (let i = 0; i < islands.length; i++)
    for (let j = i + 1; j < islands.length; j++) {
      const a = islands[i];
      const b = islands[j];
      if (!a || !b || a.name === b.name) continue;
      const key = pairKey(a.name, b.name);
      const old = pairs[key] ?? { days: [], announced: false };
      const days = [
        ...new Set([
          ...old.days,
          ...sharedDays(
            a.events.map((e) => e.at),
            b.events.map((e) => e.at),
          ),
        ]),
      ].sort();
      if (days.length)
        pairs[key] = {
          ...old,
          days,
          ...(days.length >= 3 && !old.completedAt ? { completedAt: now } : {}),
        };
    }
  return { version: 1, pairs };
}
export function stage(days: number): 0 | 1 | 2 | 3 {
  return days <= 0 ? 0 : days === 1 ? 1 : days === 2 ? 2 : 3;
}
export function assignBridgeSlots(
  names: readonly string[],
  ledger: Ledger,
): Record<string, { name: string; days: number }[]> {
  const unique = [...new Set(names)].sort();
  const result: Record<string, { name: string; days: number }[]> =
    Object.fromEntries(unique.map((name) => [name, []]));
  const candidates: { a: string; b: string; key: string; days: number }[] = [];
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      const a = unique[i];
      const b = unique[j];
      if (a === undefined || b === undefined) continue;
      const key = pairKey(a, b);
      const days = ledger.pairs[key]?.days.length ?? 0;
      if (days > 0) candidates.push({ a, b, key, days });
    }
  }
  candidates.sort(
    (a, b) => b.days - a.days || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
  );
  for (const { a, b, days } of candidates) {
    const left = result[a];
    const right = result[b];
    if (!left || !right || left.length >= 4 || right.length >= 4) continue;
    left.push({ name: b, days });
    right.push({ name: a, days });
  }
  return result;
}
export function bridgeLabel(name: string, days: number): string {
  const island = `${safeText(name).slice(0, 30)}섬`;
  return days < 3 ? `${island} 다리 ${days}/3` : island;
}
export function notice(name: string, days: number): string {
  const count = Math.min(days, 3);
  return `${safeText(name).slice(0, 30)}섬과 함께 커밋한 날 ${count}/3 · 같은 날 ${3 - count === 1 ? '하루' : `${3 - count}일`} 더 커밋하면 완성`;
}
export function loadLedger(
  storage: Pick<Storage, 'getItem'> | undefined,
): Ledger {
  try {
    const value: unknown = JSON.parse(storage?.getItem('cv-bridges') ?? 'null');
    if (
      !value ||
      typeof value !== 'object' ||
      !('version' in value) ||
      value.version !== 1 ||
      !('pairs' in value) ||
      !value.pairs ||
      typeof value.pairs !== 'object' ||
      Array.isArray(value.pairs)
    )
      return empty();
    const pairs: Record<string, Pair> = {};
    for (const [key, item] of Object.entries(value.pairs)) {
      const names: unknown = JSON.parse(key);
      if (
        !Array.isArray(names) ||
        names.length !== 2 ||
        !names.every((n: unknown) => typeof n === 'string') ||
        typeof names[0] !== 'string' ||
        typeof names[1] !== 'string' ||
        names[0] >= names[1]
      )
        return empty();
      if (
        !item ||
        typeof item !== 'object' ||
        !('days' in item) ||
        !Array.isArray(item.days) ||
        !item.days.every(
          (d: unknown) =>
            typeof d === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(d) &&
            Number.isFinite(Date.parse(d)),
        ) ||
        !('announced' in item) ||
        typeof item.announced !== 'boolean'
      )
        return empty();
      if (
        'completedAt' in item &&
        (typeof item.completedAt !== 'string' ||
          !Number.isFinite(Date.parse(item.completedAt)))
      )
        return empty();
      pairs[key] = {
        days: [...new Set<string>(item.days)].sort(),
        announced: item.announced,
        ...('completedAt' in item && typeof item.completedAt === 'string'
          ? { completedAt: item.completedAt }
          : {}),
      };
    }
    return { version: 1, pairs };
  } catch {
    return empty();
  }
}
export function saveLedger(
  storage: Pick<Storage, 'setItem'> | undefined,
  ledger: Ledger,
): void {
  try {
    storage?.setItem('cv-bridges', JSON.stringify(ledger));
  } catch {
    /* storage is optional */
  }
}

export function completePairs(ledger: Ledger): string[] {
  const completed: string[] = [];
  for (const [key, pair] of Object.entries(ledger.pairs)) {
    if (pair.days.length >= 3 && !pair.announced) {
      pair.announced = true;
      completed.push(key);
    }
  }
  return completed;
}
export function bridgeRumors(
  ledger: Ledger,
  island: string,
): import('../../shared/events').VillageEvent[] {
  return Object.entries(ledger.pairs).flatMap(([key, pair]) => {
    if (!pair.announced || !pair.completedAt) return [];
    const names: unknown = JSON.parse(key);
    if (
      !Array.isArray(names) ||
      !names.every((name: unknown) => typeof name === 'string') ||
      !names.includes(island)
    )
      return [];
    const other = names.find((name: string) => name !== island);
    if (typeof other !== 'string') return [];
    return [
      {
        id: `bridge:${key}`,
        kind: 'bridge' as const,
        build: other,
        at: pair.completedAt,
        type: 'other' as const,
        tags: [],
        message: '다리가 이어졌어',
        keyword: '',
        added: 0,
        deleted: 0,
        files: 0,
      },
    ];
  });
}
