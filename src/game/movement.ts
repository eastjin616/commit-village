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

export const CHARACTER_RADIUS = 0.45;

export function selectWanderTarget(
  candidate: () => Point,
  obstacles: readonly Obstacle[],
  occupied: readonly Point[],
  attempts = 12,
): Point | null {
  for (let i = 0; i < attempts; i++) {
    const p = candidate();
    if (Math.hypot(p.x, p.z) > islandRadiusAt(p.x, p.z) - 0.7) continue;
    if (obstacles.some((o) => Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.6))
      continue;
    if (occupied.some((o) => Math.hypot(p.x - o.x, p.z - o.z) < 1.2)) continue;
    return p;
  }
  return null;
}

export function separateCharacters(
  player: Point,
  residents: readonly Point[],
  obstacles: readonly Obstacle[],
): { player: Point; residents: Point[] } {
  let p = resolve(player, CHARACTER_RADIUS, obstacles);
  const others = residents.map((v) => resolve(v, CHARACTER_RADIUS, obstacles));
  const separate = (a: Point, b: Point, share: number) => {
    const dx = a.x - b.x,
      dz = a.z - b.z,
      distance = Math.hypot(dx, dz);
    if (distance >= CHARACTER_RADIUS * 2) return;
    const x = distance ? dx / distance : 1,
      z = distance ? dz / distance : 0;
    const overlap = CHARACTER_RADIUS * 2 - distance;
    a.x += x * overlap * share;
    a.z += z * overlap * share;
    b.x -= x * overlap * (1 - share);
    b.z -= z * overlap * (1 - share);
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < others.length; i++)
      for (let j = i + 1; j < others.length; j++)
        separate(others[i]!, others[j]!, 0.5);
    for (const other of others) separate(p, other, 1);
    p = resolve(p, CHARACTER_RADIUS, obstacles);
    for (let i = 0; i < others.length; i++)
      others[i] = resolve(others[i]!, CHARACTER_RADIUS, obstacles);
  }
  return { player: p, residents: others };
}
