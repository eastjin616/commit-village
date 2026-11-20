import { describe, expect, it } from 'vitest';
import { islandRadiusAt, keyDirection, resolve } from './movement';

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
