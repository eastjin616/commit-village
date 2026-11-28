import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createIsland } from './island';
import { bridgeModel, bridgeObstacles, bridgeSites } from './bridges';
import { owlPerch } from './owl';
import { resolve } from '../game/movement';
import {
  createConstruction,
  validPlacement,
} from '../game/construction/construction';

afterEach(() => vi.unstubAllGlobals());
it('reserves an accessible perch clear of obstacles, paths and bridge footprints', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => null }),
  });
  const world = createIsland(new THREE.Scene());
  for (const obstacle of world.obstacles.filter(
    (entry) => entry !== owlPerch,
  )) {
    expect(
      Math.hypot(owlPerch.x - obstacle.x, owlPerch.z - obstacle.z),
      `${obstacle.x},${obstacle.z}`,
    ).toBeGreaterThan(owlPerch.r + obstacle.r);
  }
  for (const obstacle of bridgeObstacles) {
    expect(
      Math.hypot(owlPerch.x - obstacle.x, owlPerch.z - obstacle.z),
    ).toBeGreaterThan(owlPerch.r + obstacle.r);
  }
  const bridge = bridgeModel(3);
  bridge.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(bridge);
  for (const site of bridgeSites) {
    const dx = owlPerch.x - site.x,
      dz = owlPerch.z - site.z;
    const x = dx * Math.cos(site.angle) - dz * Math.sin(site.angle);
    const z = dx * Math.sin(site.angle) + dz * Math.cos(site.angle);
    expect(
      Math.hypot(
        Math.max(bounds.min.x - x, 0, x - bounds.max.x),
        Math.max(bounds.min.z - z, 0, z - bounds.max.z),
      ),
    ).toBeGreaterThan(owlPerch.r);
  }
  for (const path of [
    { minX: -6, maxX: 6, minZ: -2.3, maxZ: -0.7 },
    { minX: -0.8, maxX: 0.8, minZ: -2, maxZ: 7 },
    { minX: -0.8, maxX: 0.8, minZ: -6.5, maxZ: -2.5 },
  ]) {
    expect(
      Math.hypot(
        Math.max(path.minX - owlPerch.x, 0, owlPerch.x - path.maxX),
        Math.max(path.minZ - owlPerch.z, 0, owlPerch.z - path.maxZ),
      ),
    ).toBeGreaterThan(owlPerch.r);
  }
  expect(world.obstacles).toContain(owlPerch);
  expect(validPlacement(createConstruction(), owlPerch, world.obstacles)).toBe(
    false,
  );
  const approach = resolve(
    { x: owlPerch.x, z: owlPerch.z + 1.5 },
    0.45,
    world.obstacles,
  );
  expect(
    Math.hypot(approach.x - owlPerch.x, approach.z - owlPerch.z),
  ).toBeLessThan(2.2);
});

it('moves saved decorations away from the reserved stump without losing them', async () => {
  const { clearOwlPerch } = await import('./owl');
  const state = createConstruction();
  state.decorations = [
    { kind: 'bench', x: 3, z: 2, rotation: 1 },
    { kind: 'flower', x: 2, z: 2, rotation: 0 },
  ];
  const obstacles = [owlPerch];
  expect(clearOwlPerch(state, obstacles)).toBe(true);
  expect(state.decorations).toHaveLength(2);
  expect(state.decorations[0]).toMatchObject({ kind: 'bench', rotation: 1 });
  for (const [index, decoration] of state.decorations.entries())
    expect(validPlacement(state, decoration, obstacles, index)).toBe(true);
});
