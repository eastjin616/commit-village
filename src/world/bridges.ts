import * as THREE from 'three';
import { bend } from './bend';

export const bridgeSites = [
  { x: 9.26, z: -9.26, angle: Math.atan2(9.26, -9.26) },
  { x: -3.39, z: -12.65, angle: Math.atan2(-3.39, -12.65) },
  { x: -11.34, z: 6.55, angle: Math.atan2(-11.34, 6.55) },
  { x: 3.39, z: 12.65, angle: Math.atan2(3.39, 12.65) },
] as const;
export const bridgeObstacles = bridgeSites.map(({ x, z }) => ({
  x: x * 0.9,
  z: z * 0.9,
  r: 1.4,
}));

export function bridgeModel(stage: number): THREE.Group {
  const group = new THREE.Group();
  const part = (
    geometry: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(
      geometry,
      bend(new THREE.MeshToonMaterial({ color })),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    const outline = new THREE.Mesh(
      geometry,
      bend(
        new THREE.MeshBasicMaterial({ color: '#2E2A26', side: THREE.BackSide }),
      ),
    );
    outline.scale.setScalar(1.045);
    mesh.add(outline);
    group.add(mesh);
    return mesh;
  };
  for (const z of [1, 3, 5])
    for (const x of [-0.85, 0.85])
      part(
        new THREE.CylinderGeometry(0.11, 0.13, 1.7, 7),
        '#9A6B45',
        x,
        -0.1,
        z,
      );
  if (stage >= 2) {
    const length = stage === 2 ? 3 : 6;
    for (let z = 0.3; z < length; z += 0.45)
      part(new THREE.BoxGeometry(1.6, 0.13, 0.38), '#C99A69', 0, 0.12, z);
    for (const x of [-0.85, 0.85])
      part(
        new THREE.BoxGeometry(0.07, 0.07, length),
        '#E6D7BC',
        x,
        0.6,
        length / 2,
      );
  }
  part(new THREE.BoxGeometry(0.12, 1.2, 0.12), '#9A6B45', 1.25, 0.6, -0.5);
  part(new THREE.BoxGeometry(1.1, 0.55, 0.12), '#D5AD79', 1.25, 1.15, -0.5);
  const mound = part(
    new THREE.SphereGeometry(2.3, 12, 8),
    '#9BD17A',
    0,
    -0.8,
    11,
  );
  mound.scale.y = 0.45;
  for (const x of [-0.7, 0.7]) {
    part(new THREE.CylinderGeometry(0.08, 0.12, 0.8, 6), '#9A6B45', x, 0.3, 11);
    part(new THREE.IcosahedronGeometry(0.55, 0), '#5FA347', x, 0.9, 11);
  }
  return group;
}
