import type { VillageEvent } from '../shared/events';
export type Resources = { wood: number; stone: number; books: number };
export function resources(events: readonly VillageEvent[]): Resources {
  return events.reduce<Resources>(
    (total, event) => {
      if (event.type === 'fix') total.stone++;
      else if (event.type === 'docs') total.books++;
      else total.wood++;
      return total;
    },
    { wood: 0, stone: 0, books: 0 },
  );
}
