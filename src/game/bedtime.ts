import type { Personality } from './dialogue';

export type BedtimeState =
  'out' | 'goingHome' | 'inside' | 'comingOut' | 'answeringDoor';

const homeDelay: Record<Personality, number> = {
  careful: 5,
  lazy: 15,
  chatty: 25,
};
const wakeDelay: Record<Personality, number> = {
  chatty: 5,
  lazy: 15,
  careful: 25,
};

export function initialBedtime(night: boolean): BedtimeState {
  return night ? 'inside' : 'out';
}

export function updateBedtime(
  state: BedtimeState,
  personality: Personality,
  night: boolean,
  festival: boolean,
  elapsed: number,
): BedtimeState {
  if (state === 'answeringDoor') return festival || !night ? 'out' : state;
  if (festival) {
    if (state === 'inside') return 'comingOut';
    if (state === 'goingHome') return 'out';
    return state;
  }
  if (night) {
    if (state === 'comingOut') return 'goingHome';
    if (state === 'out' && elapsed >= homeDelay[personality])
      return 'goingHome';
  } else {
    if (state === 'goingHome') return 'out';
    if (state === 'inside' && elapsed >= wakeDelay[personality])
      return 'comingOut';
  }
  return state;
}

import {
  CHARACTER_RADIUS,
  islandRadiusAt,
  type Obstacle,
  type Point,
} from './movement';

export function doorAnswerPoint(door: Point, player: Point): Point {
  const dx = player.x - door.x;
  const dz = player.z - door.z;
  const distance = Math.hypot(dx, dz);
  const offset = Math.min(1.2, distance - 1.5);
  return distance > 0
    ? {
        x: door.x + (dx / distance) * offset,
        z: door.z + (dz / distance) * offset,
      }
    : { x: door.x, z: door.z - 1.5 };
}

/** A small grid search keeps a resident's route clear of buildings and decorations. */
export function homeRoute(
  start: Point,
  goal: Point,
  obstacles: readonly Obstacle[],
): Point[] {
  const step = 0.5;
  const key = (x: number, z: number) => `${x},${z}`;
  const point = (x: number, z: number): Point => ({ x: x * step, z: z * step });
  const clear = (p: Point) =>
    Math.hypot(p.x, p.z) <= islandRadiusAt(p.x, p.z) - 0.7 &&
    obstacles.every(
      (o) => Math.hypot(p.x - o.x, p.z - o.z) >= o.r + CHARACTER_RADIUS + 0.05,
    );
  const nearest = (p: Point) => {
    const x = Math.round(p.x / step),
      z = Math.round(p.z / step);
    const candidates = [];
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++) {
        const candidate = point(x + dx, z + dz);
        if (clear(candidate))
          candidates.push({
            x: x + dx,
            z: z + dz,
            distance: Math.hypot(candidate.x - p.x, candidate.z - p.z),
          });
      }
    return candidates.sort((a, b) => a.distance - b.distance)[0];
  };
  const begin = nearest(start),
    end = nearest(goal);
  if (!begin || !end) return [];
  const open = [{ x: begin.x, z: begin.z, cost: 0, score: 0 }];
  const costs = new Map([[key(begin.x, begin.z), 0]]);
  const parents = new Map<string, string>();
  while (open.length) {
    open.sort((a, b) => a.score - b.score);
    const current = open.shift()!;
    const currentKey = key(current.x, current.z);
    if (current.cost !== costs.get(currentKey)) continue;
    if (current.x === end.x && current.z === end.z) {
      const result: Point[] = [];
      let cursor: string | undefined = currentKey;
      while (cursor) {
        const [x, z] = cursor.split(',').map(Number);
        result.push(point(x!, z!));
        cursor = parents.get(cursor);
      }
      result.reverse();
      result.push(goal);
      return result;
    }
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue;
        const x = current.x + dx,
          z = current.z + dz;
        if (
          !clear(point(x, z)) ||
          (dx &&
            dz &&
            (!clear(point(current.x + dx, current.z)) ||
              !clear(point(current.x, current.z + dz))))
        )
          continue;
        const cost = current.cost + Math.hypot(dx, dz);
        const nextKey = key(x, z);
        if (cost >= (costs.get(nextKey) ?? Infinity)) continue;
        costs.set(nextKey, cost);
        parents.set(nextKey, currentKey);
        open.push({
          x,
          z,
          cost,
          score: cost + Math.hypot(x - end.x, z - end.z),
        });
      }
  }
  return [];
}

export type DoorPhase =
  | 'opening'
  | 'walkingOut'
  | 'yawning'
  | 'talking'
  | 'farewell'
  | 'turningHome'
  | 'walkingHome'
  | 'done';
export function doorFacingTarget(phase: DoorPhase): 'front' | 'player' | 'door' {
  switch (phase) {
    case 'opening':
    case 'walkingOut':
      return 'front';
    case 'yawning':
    case 'talking':
    case 'farewell':
      return 'player';
    case 'turningHome':
    case 'walkingHome':
    case 'done':
      return 'door';
  }
}

export function updateDoorPhase(
  phase: DoorPhase,
  elapsed: number,
  closed: boolean,
  reduced: boolean,
): DoorPhase {
  if (phase === 'opening' && elapsed >= (reduced ? 0 : 0.3))
    return reduced ? 'talking' : 'walkingOut';
  if (phase === 'walkingOut' && elapsed >= 0.8) return 'yawning';
  if (phase === 'yawning' && elapsed >= 1) return 'talking';
  if (phase === 'talking' && closed) return reduced ? 'done' : 'farewell';
  if (phase === 'farewell' && elapsed >= 0.35) return 'turningHome';
  if (phase === 'turningHome' && elapsed >= 0.2) return 'walkingHome';
  if (phase === 'walkingHome' && elapsed >= 0.8) return 'done';
  return phase;
}
