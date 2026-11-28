/** The stump remains in place even when its visitor is absent. */
export const owlPerch = { x: 3, z: 2, r: 0.65 };

import {
  validPlacement,
  type Construction,
} from '../game/construction/construction';
import type { Obstacle } from '../game/movement';

/** Move previously saved items off the new reservation without changing their cost. */
export function clearOwlPerch(
  state: Construction,
  obstacles: readonly Obstacle[],
): boolean {
  let changed = false;
  for (const [index, item] of state.decorations.entries()) {
    if (validPlacement(state, item, [owlPerch], index)) continue;
    const candidates = [];
    for (let x = -13; x <= 13; x++)
      for (let z = -13; z <= 13; z++) candidates.push({ x, z });
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - item.x, a.z - item.z) -
        Math.hypot(b.x - item.x, b.z - item.z),
    );
    const target = candidates.find((point) =>
      validPlacement(state, point, obstacles, index),
    );
    if (target) {
      item.x = target.x;
      item.z = target.z;
      changed = true;
    }
  }
  return changed;
}
