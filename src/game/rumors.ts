import type { VillageEvent } from '../shared/events';
function day(value: string): number {
  const d = new Date(value);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export function knownRumors(
  events: readonly VillageEvent[],
  villagers: readonly string[],
  today: string,
): Record<string, VillageEvent[]> {
  const result: Record<string, VillageEvent[]> = Object.fromEntries(
    villagers.map((name) => [name, []]),
  );
  for (const event of events) {
    const elapsed = Math.floor(day(today) - day(event.at));
    if (elapsed < 0) continue;
    const count = Math.min(villagers.length, 2 ** Math.min(elapsed, 30));
    for (const name of villagers.slice(0, count)) result[name]?.push(event);
  }
  return result;
}
