import * as THREE from 'three';
import { bend } from './bend';
import { useModel } from './models';
import type { DecorationKind } from '../game/construction/construction';

export function decorationModel(
  kind: DecorationKind,
  ghost?: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const part = (
    geometry: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) => {
    const material = bend(
      new THREE.MeshToonMaterial({
        color,
        transparent: !!ghost,
        opacity: ghost ? 0.5 : 1,
      }),
    );
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (!ghost) {
      const edge = new THREE.Mesh(
        geometry,
        bend(
          new THREE.MeshBasicMaterial({
            color: '#2E2A26',
            side: THREE.BackSide,
          }),
        ),
      );
      edge.scale.setScalar(1.06);
      mesh.add(edge);
    }
    group.add(mesh);
    return mesh;
  };
  if (kind === 'flower') {
    part(new THREE.BoxGeometry(0.85, 0.2, 0.85), '#B98556', 0, 0.1, 0);
    for (const [x, z] of [
      [-0.22, -0.2],
      [0.22, -0.2],
      [0, 0.2],
    ] as const)
      part(new THREE.IcosahedronGeometry(0.17, 0), '#F7A8B8', x, 0.32, z);
  } else if (kind === 'fence') {
    for (const x of [-0.35, 0.35])
      part(new THREE.BoxGeometry(0.12, 0.8, 0.12), '#B98556', x, 0.4, 0);
    for (const y of [0.25, 0.6])
      part(new THREE.BoxGeometry(0.85, 0.1, 0.1), '#E9C9A0', 0, y, 0);
  } else if (kind === 'path')
    part(new THREE.BoxGeometry(0.9, 0.1, 0.9), '#B9B3A8', 0, 0.05, 0);
  else if (kind === 'bench') {
    part(new THREE.BoxGeometry(0.85, 0.12, 0.4), '#B98556', 0, 0.42, 0);
    part(new THREE.BoxGeometry(0.85, 0.4, 0.1), '#E9C9A0', 0, 0.65, -0.18);
    for (const x of [-0.3, 0.3])
      part(new THREE.BoxGeometry(0.1, 0.4, 0.35), '#9A6B45', x, 0.2, 0);
  } else if (kind === 'lamp') {
    part(new THREE.CylinderGeometry(0.06, 0.1, 1.3, 8), '#2E2A26', 0, 0.65, 0);
    part(new THREE.BoxGeometry(0.35, 0.35, 0.35), '#FFE38A', 0, 1.4, 0);
  } else {
    for (let i = 0; i < 3; i++) {
      const book = part(
        new THREE.BoxGeometry(0.6, 0.14, 0.45),
        ['#6E8FD6', '#E4775B', '#9BD17A'][i] ?? '#6E8FD6',
        0,
        0.08 + i * 0.14,
        0,
      );
      book.rotation.y = i * 0.18;
    }
  }
  if (kind === 'fence' && !ghost) useModel('fence', group);
  return group;
}
export function tintGhost(group: THREE.Group, valid: boolean): void {
  group.traverse((object) => {
    if (
      object instanceof THREE.Mesh &&
      object.material instanceof THREE.MeshToonMaterial
    )
      object.material.color.set(valid ? '#688D51' : '#E4775B');
  });
}
