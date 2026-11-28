import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createIsland } from './island';
import { blendNumber, themes } from './timeOfDay';

afterEach(() => vi.unstubAllGlobals());

it('blends lantern light with the time theme', () => {
  expect(themes.day.lantern).toBe(0);
  expect(themes.night.lantern).toBe(1);
  expect(themes.dawn.lantern).toBeGreaterThan(0);
  expect(themes.sunset.lantern).toBeGreaterThan(0);
  expect(blendNumber(themes.day.lantern, themes.night.lantern, 0.5)).toBe(0.5);
});

it('shows moving smoke only for occupied homes and freezes two puffs for reduced motion', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => null }),
  });
  const scene = new THREE.Scene();
  const world = createIsland(scene);
  const smoke = scene.children.filter(
    (object): object is THREE.Mesh =>
      object instanceof THREE.Mesh &&
      object.geometry.type === 'SphereGeometry' &&
      object.material instanceof THREE.MeshBasicMaterial &&
      object.material.color.getHexString() === 'd8d8d2',
  );
  expect(smoke).toHaveLength(12);
  const home = world.homes[0]!;
  home.setSmoke(true, 0, false);
  expect(smoke.filter((puff) => puff.visible)).toHaveLength(4);
  const height = smoke[0]!.position.y;
  home.setSmoke(true, 1, false);
  expect(smoke[0]!.position.y).toBeGreaterThan(height);
  home.setSmoke(true, 1, true);
  const stillHeight = smoke[0]!.position.y;
  home.setSmoke(true, 8, true);
  expect(smoke.filter((puff) => puff.visible)).toHaveLength(2);
  expect(smoke[0]!.position.y).toBe(stillHeight);
  home.setSmoke(false, 8, true);
  expect(smoke.filter((puff) => puff.visible)).toHaveLength(0);
});
