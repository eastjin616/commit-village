import type { VillageEvent } from '../../shared/events';
import { parseEvents } from '../events-loader';
import {
  createConstruction,
  receiveEvents,
  type Construction,
  type Landmark,
  type DecorationKind,
  type Rotation,
} from './construction';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
const key = (island: string) => `commit-village-construction:${island}`;
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const landmarks: Landmark[] = ['workshop', 'library', 'lighthouse', 'plaza'];
const kinds: DecorationKind[] = [
  'flower',
  'fence',
  'path',
  'bench',
  'lamp',
  'books',
];
export function loadConstruction(
  storage: StorageLike | undefined,
  island: string,
  events: readonly VillageEvent[],
): Construction {
  const state = createConstruction();
  try {
    const value: unknown = JSON.parse(storage?.getItem(key(island)) ?? 'null');
    if (record(value) && Array.isArray(value.received)) {
      const wrapper = {
        version: 1,
        generatedAt: new Date().toISOString(),
        islands: [
          {
            name: island,
            commits: 0,
            byType: {
              feat: 0,
              fix: 0,
              docs: 0,
              test: 0,
              refactor: 0,
              chore: 0,
              other: 0,
            },
            streak: 0,
            idleDays: null,
            events: value.received,
          },
        ],
      };
      const parsed = parseEvents(JSON.stringify(wrapper));
      if (!parsed.sample)
        receiveEvents(state, parsed.data.islands[0]?.events ?? []);
      if (Array.isArray(value.buildRumors)) {
        const rumorWrapper = {
          ...wrapper,
          islands: [{ ...wrapper.islands[0], events: value.buildRumors }],
        };
        const rumors = parseEvents(JSON.stringify(rumorWrapper));
        if (!rumors.sample)
          state.buildRumors = (rumors.data.islands[0]?.events ?? []).filter(
            (event) =>
              event.kind === 'build' && typeof event.build === 'string',
          );
      }
      const spent = value.spent;
      if (
        record(spent) &&
        ['wood', 'stone', 'books'].every(
          (k) =>
            typeof spent[k] === 'number' &&
            Number.isFinite(spent[k]) &&
            Number(spent[k]) >= 0,
        )
      ) {
        state.spent = {
          wood: Number(spent.wood),
          stone: Number(spent.stone),
          books: Number(spent.books),
        };
      }
      if (record(value.landmarks))
        for (const id of landmarks) {
          const item = value.landmarks[id];
          if (record(item) && item.kind === 'complete')
            state.landmarks[id] = { kind: 'complete' };
          else if (
            record(item) &&
            item.kind === 'building' &&
            (item.remaining === 1 || item.remaining === 2)
          )
            state.landmarks[id] = {
              kind: 'building',
              remaining: item.remaining,
            };
        }
      if (Array.isArray(value.decorations))
        for (const item of value.decorations) {
          if (
            record(item) &&
            kinds.some((kind) => kind === item.kind) &&
            Number.isInteger(item.x) &&
            Number.isInteger(item.z) &&
            [0, 1, 2, 3].includes(Number(item.rotation))
          )
            state.decorations.push({
              kind: item.kind as DecorationKind,
              x: Number(item.x),
              z: Number(item.z),
              rotation: item.rotation as Rotation,
            });
        }
    }
  } catch {
    /* unavailable or invalid storage */
  }
  receiveEvents(state, events);
  return state;
}
export function saveConstruction(
  storage: StorageLike | undefined,
  island: string,
  state: Construction,
): void {
  try {
    storage?.setItem(key(island), JSON.stringify(state));
  } catch {
    /* optional storage */
  }
}
