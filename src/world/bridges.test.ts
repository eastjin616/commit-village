import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { bridgeModel, bridgeSites } from './bridges';
import { createIsland } from './island';
import { resolve } from '../game/movement';

afterEach(() => vi.unstubAllGlobals());

it('keeps the entire bridge footprint clear of island obstacles and paths', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => null }),
  });
  const world = createIsland(new THREE.Scene());
  const model = bridgeModel(3);
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const paths = [
    { minX: -6, maxX: 6, minZ: -2.3, maxZ: -0.7 },
    { minX: -0.8, maxX: 0.8, minZ: -2, maxZ: 7 },
    { minX: -0.8, maxX: 0.8, minZ: -6.5, maxZ: -2.5 },
  ];
  for (const site of bridgeSites) {
    const toLocal = (x: number, z: number) => {
      const dx = x - site.x,
        dz = z - site.z;
      return {
        x: dx * Math.cos(site.angle) - dz * Math.sin(site.angle),
        z: dx * Math.sin(site.angle) + dz * Math.cos(site.angle),
      };
    };
    const distance = (x: number, z: number) => {
      const p = toLocal(x, z);
      return Math.hypot(
        Math.max(bounds.min.x - p.x, 0, p.x - bounds.max.x),
        Math.max(bounds.min.z - p.z, 0, p.z - bounds.max.z),
      );
    };
    for (const obstacle of world.obstacles)
      expect(
        distance(obstacle.x, obstacle.z),
        `site ${site.x},${site.z} obstacle ${obstacle.x},${obstacle.z}`,
      ).toBeGreaterThan(obstacle.r);
    for (const path of paths)
      for (let x = path.minX; x <= path.maxX; x += 0.2)
        for (let z = path.minZ; z <= path.maxZ; z += 0.2)
          expect(distance(x, z)).toBeGreaterThan(0);
    const arrival = resolve(
      { x: site.x * 0.85, z: site.z * 0.85 },
      0.45,
      world.obstacles,
    );
    expect(
      Math.hypot(arrival.x - site.x, arrival.z - site.z, 1.8),
    ).toBeLessThan(3);
  }
});

it('projects the first two bridge labels into the default camera view', () => {
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 300);
  camera.position.set(0, 13, 17);
  camera.lookAt(0, 1, 2);
  camera.updateMatrixWorld();
  for (const site of bridgeSites.slice(0, 2)) {
    const point = new THREE.Vector3(site.x, 1.8, site.z).applyMatrix4(
      camera.matrixWorldInverse,
    );
    const depth = Math.max(0, -point.z - 20);
    point.y -= 0.0045 * depth * depth;
    point.applyMatrix4(camera.projectionMatrix);
    expect(Math.abs(point.x)).toBeLessThan(1);
    expect(Math.abs(point.y)).toBeLessThan(1);
  }
});
