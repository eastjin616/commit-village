import type { VillageEvent } from '../shared/events';

export function recentEvents(
  events: readonly VillageEvent[],
  lastVisitAt: string | null,
  now: string,
): VillageEvent[] {
  const end = Date.parse(now);
  const start = lastVisitAt === null ? end - 86400000 : Date.parse(lastVisitAt);
  return events.filter((event) => {
    const at = Date.parse(event.at);
    return (lastVisitAt === null ? at >= start : at > start) && at <= end;
  });
}
