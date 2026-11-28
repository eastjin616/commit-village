import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { thumbnailFrame, visibleModelBounds } from './thumbnails';

describe('thumbnailFrame', () => {
  it('centers an offset box and fits all corners in the camera view', () => {
    const frame = thumbnailFrame(
      { min: { x: -1, y: 2, z: -3 }, max: { x: 3, y: 8, z: 1 } },
      38,
    );
    expect(frame.target).toEqual({ x: 1, y: 5, z: -1 });
    expect(frame.distance).toBeGreaterThan(10);
  });
  it('fills about 85% of the frame for a tall narrow model', () => {
    const box = {
      min: { x: -0.4, y: 0, z: -0.4 },
      max: { x: 0.4, y: 8, z: 0.4 },
    };
    const frame = thumbnailFrame(box, 38);
    const target = new THREE.Vector3(
      frame.target.x,
      frame.target.y,
      frame.target.z,
    );
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
    camera.position
      .copy(target)
      .add(
        new THREE.Vector3(1, 0.75, 1)
          .normalize()
          .multiplyScalar(frame.distance),
      );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let extent = 0;
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const p = new THREE.Vector3(x, y, z).project(camera);
          extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y));
        }
    expect(extent).toBeCloseTo(0.85, 4);
  });
  it('excludes hidden, translucent and outline meshes from bounds', () => {
    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshBasicMaterial(),
      ),
    );
    const hidden = new THREE.Mesh(
      new THREE.BoxGeometry(100, 100, 100),
      new THREE.MeshBasicMaterial(),
    );
    hidden.visible = false;
    root.add(hidden);
    root.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(80, 80, 80),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4 }),
      ),
    );
    root.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(60, 60, 60),
        new THREE.MeshBasicMaterial({ side: THREE.BackSide }),
      ),
    );
    const bounds = visibleModelBounds(root);
    expect(bounds.getSize(new THREE.Vector3()).toArray()).toEqual([2, 2, 2]);
  });
  it('keeps a nonzero distance for a degenerate box', () => {
    expect(
      thumbnailFrame(
        { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
        38,
      ).distance,
    ).toBeGreaterThan(0);
  });
});
