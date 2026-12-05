import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCharacters } from './characters';
import { defaultAvatar } from './avatar';

describe('human character', () => {
  it('covers the front crown with hair and disposes replaced geometry', () => {
    const scene = new THREE.Scene();
    const characters = createCharacters(
      scene,
      (geometry, material, x = 0, y = 0, z = 0, parent) => {
        const result = new THREE.Mesh(geometry, material);
        result.position.set(x, y, z);
        parent?.add(result);
        return result;
      },
      (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts }),
      () => false,
    );
    const person = characters.human(defaultAvatar);
    person.group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(
      new THREE.Vector3(0, 3, 0.3),
      new THREE.Vector3(0, -1, 0),
    );
    const first = ray.intersectObject(person.head, true)[0];
    expect(first?.object).toBeInstanceOf(THREE.Mesh);
    const material =
      first?.object instanceof THREE.Mesh ? first.object.material : null;
    expect(
      material instanceof THREE.MeshToonMaterial &&
        material.color.getHexString(),
    ).toBe('393238');
    const oldGeometry =
      first?.object instanceof THREE.Mesh ? first.object.geometry : null;
    let disposed = false;
    oldGeometry?.addEventListener('dispose', () => {
      disposed = true;
    });
    characters.applyAvatar(person, { ...defaultAvatar, hair: 'pigtails' });
    expect(disposed).toBe(true);
  });
  it('updates appearance while preserving animation objects', () => {
    const scene = new THREE.Scene();
    const mesh = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material | THREE.Material[],
      x = 0,
      y = 0,
      z = 0,
      parent?: THREE.Object3D,
    ) => {
      const result = new THREE.Mesh(geometry, material);
      result.position.set(x, y, z);
      parent?.add(result);
      return result;
    };
    const characters = createCharacters(
      scene,
      mesh,
      (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts }),
      () => false,
    );
    const person = characters.human(defaultAvatar);
    const head = person.head;
    const eyes = person.eyes;
    characters.applyAvatar(person, {
      ...defaultAvatar,
      hair: 'pigtails',
      face: 'sleepy',
    });
    expect(person.head).toBe(head);
    expect(person.eyes).toBe(eyes);
    expect(person.eyes).toHaveLength(2);
    expect(() => characters.animateWalk(person, true, 0.1)).not.toThrow();
  });
});

it('keeps the human compact with a visible body', () => {
  const scene = new THREE.Scene();
  const characters = createCharacters(
    scene,
    (geometry, material, x = 0, y = 0, z = 0, parent) => {
      const item = new THREE.Mesh(geometry, material);
      item.position.set(x, y, z);
      parent?.add(item);
      return item;
    },
    (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts }),
    () => false,
  );
  const person = characters.human(defaultAvatar);
  person.group.updateMatrixWorld(true);
  const skull = person.head.children[0]!;
  const head = new THREE.Box3().setFromObject(skull);
  const bounds = new THREE.Box3().setFromObject(person.group);
  const height = bounds.max.y - bounds.min.y;
  const headHeight = head.max.y - head.min.y;
  expect(height).toBeGreaterThan(1.1);
  expect(height).toBeLessThan(1.4);
  expect(headHeight / height).toBeGreaterThan(0.38);
  expect(headHeight / height).toBeLessThan(0.47);
});
