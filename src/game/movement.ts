export type Point = { x: number; z: number };
export type Obstacle = Point & { r: number };
export const islandShape = (a: number): number =>
  1 + 0.07 * Math.sin(3 * a + 0.5) + 0.045 * Math.sin(5 * a + 2);
export const islandRadiusAt = (x: number, z: number): number =>
  13 * islandShape(Math.atan2(z, x));
export function keyDirection(keys: ReadonlySet<string>): Point {
  const x =
    Number(keys.has('d') || keys.has('arrowright')) -
    Number(keys.has('a') || keys.has('arrowleft'));
  const z =
    Number(keys.has('s') || keys.has('arrowdown')) -
    Number(keys.has('w') || keys.has('arrowup'));
  const length = Math.hypot(x, z);
  return length ? { x: x / length, z: z / length } : { x: 0, z: 0 };
}
export function resolve(
  point: Point,
  radius: number,
  obstacles: readonly Obstacle[],
): Point {
  let { x, z } = point;
  for (const o of obstacles) {
    const dx = x - o.x,
      dz = z - o.z,
      distance = Math.hypot(dx, dz),
      min = o.r + radius;
    if (distance < min) {
      x = o.x + (distance ? dx / distance : 1) * min;
      z = o.z + (distance ? dz / distance : 0) * min;
    }
  }
  const limit = islandRadiusAt(x, z) - 0.7,
    distance = Math.hypot(x, z);
  if (distance > limit) {
    x *= limit / distance;
    z *= limit / distance;
  }
  return { x, z };
}
