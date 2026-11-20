import type { VillageEvent, EventType } from '../../shared/events';
import { islandRadiusAt, type Obstacle, type Point } from '../movement';
import { resources, type Resources } from '../resources';

export type Landmark = 'workshop' | 'library' | 'lighthouse' | 'plaza';
export type DecorationKind =
  'flower' | 'fence' | 'path' | 'bench' | 'lamp' | 'books';
export type Rotation = 0 | 1 | 2 | 3;
export type LandmarkState =
  | { kind: 'absent' }
  | { kind: 'building'; remaining: number }
  | { kind: 'complete' };
export type Decoration = Point & { kind: DecorationKind; rotation: Rotation };
export type Construction = {
  received: VillageEvent[];
  buildRumors: VillageEvent[];
  spent: Resources;
  landmarks: Record<Landmark, LandmarkState>;
  decorations: Decoration[];
};
const zero = (): Resources => ({ wood: 0, stone: 0, books: 0 });
export const landmarkDefinitions: Record<
  Landmark,
  { name: string; cost: Resources; type: EventType | 'merge'; count: number }
> = {
  workshop: {
    name: '공방',
    cost: { wood: 10, stone: 3, books: 0 },
    type: 'feat',
    count: 3,
  },
  library: {
    name: '도서관',
    cost: { wood: 6, stone: 0, books: 5 },
    type: 'docs',
    count: 3,
  },
  lighthouse: {
    name: '등대',
    cost: { wood: 4, stone: 8, books: 0 },
    type: 'test',
    count: 3,
  },
  plaza: {
    name: '광장',
    cost: { wood: 8, stone: 8, books: 0 },
    type: 'merge',
    count: 1,
  },
};
export const decorationDefinitions: Record<
  DecorationKind,
  { name: string; cost: Resources; requires?: Landmark }
> = {
  flower: { name: '꽃 화단', cost: { wood: 1, stone: 0, books: 0 } },
  fence: { name: '울타리', cost: { wood: 2, stone: 0, books: 0 } },
  path: { name: '돌길', cost: { wood: 0, stone: 1, books: 0 } },
  bench: {
    name: '벤치',
    cost: { wood: 3, stone: 0, books: 0 },
    requires: 'workshop',
  },
  lamp: {
    name: '가로등',
    cost: { wood: 1, stone: 2, books: 0 },
    requires: 'workshop',
  },
  books: {
    name: '책 더미',
    cost: { wood: 0, stone: 0, books: 2 },
    requires: 'library',
  },
};
export function createConstruction(): Construction {
  return {
    received: [],
    buildRumors: [],
    spent: zero(),
    landmarks: {
      workshop: { kind: 'absent' },
      library: { kind: 'absent' },
      lighthouse: { kind: 'absent' },
      plaza: { kind: 'absent' },
    },
    decorations: [],
  };
}
export function receiveEvents(
  state: Construction,
  events: readonly VillageEvent[],
): Landmark[] {
  const ids = new Set(state.received.map((event) => event.id));
  const completed: Landmark[] = [];
  for (const event of events) {
    if (ids.has(event.id)) continue;
    ids.add(event.id);
    state.received.push(event);
    for (const key of Object.keys(state.landmarks) as Landmark[]) {
      const building = state.landmarks[key];
      if (building.kind !== 'building') continue;
      if (building.remaining <= 1) {
        state.landmarks[key] = { kind: 'complete' };
        completed.push(key);
      } else building.remaining--;
    }
  }
  return completed;
}
export function available(state: Construction, bonusStone: number): Resources {
  const total = resources(state.received);
  return {
    wood: total.wood - state.spent.wood,
    stone: total.stone + bonusStone - state.spent.stone,
    books: total.books - state.spent.books,
  };
}
export function unlockReason(
  state: Construction,
  landmark: Landmark,
): string | null {
  const def = landmarkDefinitions[landmark];
  const count = state.received.filter((event) =>
    def.type === 'merge'
      ? event.tags.includes('merge')
      : event.type === def.type,
  ).length;
  const missing = Math.max(0, def.count - count);
  return missing
    ? `${def.type === 'merge' ? '머지' : def.type + ' 커밋'} ${missing}개 더 필요`
    : null;
}
function canPay(balance: Resources, cost: Resources): boolean {
  return (
    balance.wood >= cost.wood &&
    balance.stone >= cost.stone &&
    balance.books >= cost.books
  );
}
function changeSpent(state: Construction, cost: Resources, sign: number): void {
  state.spent.wood += sign * cost.wood;
  state.spent.stone += sign * cost.stone;
  state.spent.books += sign * cost.books;
}
export function startLandmark(
  state: Construction,
  landmark: Landmark,
  bonusStone: number,
): boolean {
  const cost = landmarkDefinitions[landmark].cost;
  if (
    state.landmarks[landmark].kind !== 'absent' ||
    unlockReason(state, landmark) ||
    !canPay(available(state, bonusStone), cost)
  )
    return false;
  changeSpent(state, cost, 1);
  state.landmarks[landmark] = { kind: 'building', remaining: 2 };
  return true;
}
export function validPlacement(
  state: Construction,
  point: Point,
  obstacles: readonly Obstacle[],
  ignoreIndex = -1,
): boolean {
  if (!Number.isInteger(point.x) || !Number.isInteger(point.z)) return false;
  for (const dx of [-0.5, 0.5])
    for (const dz of [-0.5, 0.5])
      if (
        Math.hypot(point.x + dx, point.z + dz) >
        islandRadiusAt(point.x + dx, point.z + dz)
      )
        return false;
  if (
    obstacles.some(
      (o) =>
        Math.hypot(
          Math.max(Math.abs(point.x - o.x) - 0.5, 0),
          Math.max(Math.abs(point.z - o.z) - 0.5, 0),
        ) < o.r,
    )
  )
    return false;
  return !state.decorations.some(
    (d, i) => i !== ignoreIndex && d.x === point.x && d.z === point.z,
  );
}
export function placeDecoration(
  state: Construction,
  kind: DecorationKind,
  point: Point,
  rotation: Rotation,
  obstacles: readonly Obstacle[],
  bonusStone: number,
): boolean {
  const def = decorationDefinitions[kind];
  if (
    (def.requires && state.landmarks[def.requires].kind !== 'complete') ||
    !canPay(available(state, bonusStone), def.cost) ||
    !validPlacement(state, point, obstacles)
  )
    return false;
  changeSpent(state, def.cost, 1);
  state.decorations.push({ kind, ...point, rotation });
  return true;
}
export function moveDecoration(
  state: Construction,
  index: number,
  point: Point,
  rotation: Rotation,
  obstacles: readonly Obstacle[],
): boolean {
  const decoration = state.decorations[index];
  if (!decoration || !validPlacement(state, point, obstacles, index))
    return false;
  Object.assign(decoration, point, { rotation });
  return true;
}
export function removeDecoration(state: Construction, index: number): boolean {
  const decoration = state.decorations[index];
  if (!decoration) return false;
  changeSpent(state, decorationDefinitions[decoration.kind].cost, -1);
  state.decorations.splice(index, 1);
  return true;
}
