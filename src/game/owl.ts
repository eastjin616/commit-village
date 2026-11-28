import type { VillageEvent } from '../shared/events';
export function owlEvent(
  events: VillageEvent[],
  now: Date,
  dark: boolean,
): VillageEvent | null {
  if (!dark) return null;
  return (
    events
      .filter((event) => {
        const date = new Date(event.at);
        const age = now.getTime() - date.getTime();
        return (
          age >= 0 &&
          age <= 7 * 86400000 &&
          date.getHours() >= 2 &&
          date.getHours() < 5
        );
      })
      .sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
  );
}
