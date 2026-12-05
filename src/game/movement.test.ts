import { describe, expect, it } from 'vitest';
import {
  CHARACTER_RADIUS,
  islandRadiusAt,
  keyDirection,
  resolve,
  separateCharacters,
  selectWanderTarget,
} from './movement';

describe('movement', () => {
  it('uses the prototype island outline', () => {
    expect(islandRadiusAt(1, 0)).toBeCloseTo(
      13 * (1 + 0.07 * Math.sin(0.5) + 0.045 * Math.sin(2)),
    );
  });
  it('pushes characters out of obstacles, including their center', () => {
    expect(resolve({ x: 0, z: 0 }, 0.5, [{ x: 0, z: 0, r: 1 }])).toEqual({
      x: 1.5,
      z: 0,
    });
  });
  it('keeps characters inside the island', () => {
    const p = resolve({ x: 100, z: 0 }, 0.45, []);
    expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(
      islandRadiusAt(p.x, p.z) - 0.7 + 1e-8,
    );
  });
  it('normalizes diagonal keys and cancels opposites', () => {
    const diagonal = keyDirection(new Set(['w', 'd']));
    expect(diagonal.x).toBeCloseTo(Math.SQRT1_2);
    expect(diagonal.z).toBeCloseTo(-Math.SQRT1_2);
    expect(keyDirection(new Set(['w', 'arrowdown']))).toEqual({ x: 0, z: 0 });
  });
});

describe('character spacing', () => {
  it('blocks the player and shares displacement between residents', () => {
    const result = separateCharacters(
      { x: 0, z: 0 },
      [
        { x: 0.5, z: 0 },
        { x: 0.7, z: 0 },
      ],
      [],
    );
    expect(result.player.x).toBeLessThanOrEqual(-0.4);
    expect(
      Math.hypot(
        result.residents[0]!.x - result.residents[1]!.x,
        result.residents[0]!.z - result.residents[1]!.z,
      ),
    ).toBeCloseTo(CHARACTER_RADIUS * 2);
  });
  it('resolves coincident residents and keeps them outside obstacles', () => {
    const obstacle = { x: 0, z: 0, r: 1 };
    const result = separateCharacters(
      { x: -4, z: 0 },
      [
        { x: 1.3, z: 0 },
        { x: 1.3, z: 0 },
      ],
      [obstacle],
    );
    for (const resident of result.residents) {
      expect(Math.hypot(resident.x, resident.z)).toBeGreaterThanOrEqual(
        1 + CHARACTER_RADIUS - 1e-8,
      );
    }
    expect(
      Math.hypot(
        result.residents[0]!.x - result.residents[1]!.x,
        result.residents[0]!.z - result.residents[1]!.z,
      ),
    ).toBeGreaterThan(0);
  });
  it('rejects blocked, crowded and outside targets and stops after retries', () => {
    const candidates = [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
      { x: 30, z: 0 },
      { x: 7, z: 0 },
    ];
    expect(
      selectWanderTarget(
        () => candidates.shift()!,
        [{ x: 0, z: 0, r: 1 }],
        [{ x: 4, z: 0 }],
        4,
      ),
    ).toEqual({ x: 7, z: 0 });
    expect(
      selectWanderTarget(() => ({ x: 0, z: 0 }), [{ x: 0, z: 0, r: 1 }], [], 2),
    ).toBeNull();
  });
});
