import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MODEL_SPECS, createModel, toonMaterial } from './models';

describe('KayKit models', () => {
  it('maps the requested models to local files and positive dimensions', () => {
    expect(MODEL_SPECS.homeRed.file).toContain('building_home_A_red.gltf');
    expect(MODEL_SPECS.scaffold.file).toContain('building_scaffolding.gltf');
    for (const spec of Object.values(MODEL_SPECS)) {
      expect(spec.file).toMatch(/\.gltf$/);
      expect(spec.width).toBeGreaterThan(0);
      expect(spec.height).toBeGreaterThan(0);
    }
  });
  it('keeps the fallback when loading failed', () => {
    const fallback = new THREE.Group();
    expect(createModel(undefined, fallback)).toBe(fallback);
  });
  it('keeps the texture when converting to toon material', () => {
    const map = new THREE.Texture();
    const result = toonMaterial(new THREE.MeshStandardMaterial({ map }));
    expect(result).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(result.map).toBe(map);
    expect(result.gradientMap).toBeInstanceOf(THREE.DataTexture);
  });
});
