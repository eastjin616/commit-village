import * as THREE from 'three';
import { bend } from './bend';
import { islandShape, islandRadiusAt, type Obstacle } from '../game/movement';
export function createIsland(scene: THREE.Scene) {
  const matCache = new Map<string, THREE.MeshLambertMaterial>();
  function M(
    color: THREE.ColorRepresentation,
    opts?: THREE.MeshLambertMaterialParameters,
  ) {
    const key = color + JSON.stringify(opts || {});
    if (!opts && matCache.has(key)) return matCache.get(key)!;
    const m = bend(
      new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {})),
    );
    if (!opts) matCache.set(key, m);
    return m;
  }
  function B(
    color: THREE.ColorRepresentation,
    opts?: THREE.MeshBasicMaterialParameters,
  ) {
    return bend(
      new THREE.MeshBasicMaterial(Object.assign({ color }, opts || {})),
    );
  }

  function mesh(
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x = 0,
    y = 0,
    z = 0,
    parent: THREE.Object3D = scene,
  ) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /* ---------- island ---------- */
  const R = 13;
  const shapeR = islandShape;
  function shapedCylinder(radius: number, height: number, seg: number) {
    const g = new THREE.CylinderGeometry(radius, radius * 1.04, height, seg, 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      if (Math.abs(x) < 1e-6 && Math.abs(z) < 1e-6) continue;
      const k = shapeR(Math.atan2(z, x));
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    return g;
  }
  const grass = mesh(
    shapedCylinder(R, 1.2, 72),
    [M('#B98556'), M('#9BD17A'), M('#B98556')],
    0,
    -0.6,
    0,
  );
  grass.castShadow = false;
  const sand = mesh(
    shapedCylinder(R + 2.2, 1.0, 72),
    [M('#E8D3A2'), M('#F3E3BC'), M('#E8D3A2')],
    0,
    -0.85,
    0,
  );
  sand.castShadow = false;

  const waterMat = B('#8FD3E0');
  const water = mesh(new THREE.PlaneGeometry(400, 400), waterMat, 0, -1.0, 0);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;
  water.receiveShadow = false;
  const foamMat = B('#FFFFFF', { transparent: true, opacity: 0.55 });
  const foam = mesh(shapedCylinder(R + 2.6, 0.05, 72), foamMat, 0, -0.97, 0);
  foam.castShadow = false;
  foam.receiveShadow = false;

  /* dirt paths */
  const pathMat = M('#E2C895');
  mesh(
    new THREE.BoxGeometry(12, 0.04, 1.6),
    pathMat,
    0,
    0.02,
    -1.5,
  ).castShadow = false;
  mesh(new THREE.BoxGeometry(1.6, 0.04, 9), pathMat, 0, 0.02, 2.5).castShadow =
    false;
  mesh(new THREE.BoxGeometry(1.6, 0.04, 4), pathMat, 0, 0.02, -4.5).castShadow =
    false;

  /* ---------- world objects ---------- */
  const obstacles: Obstacle[] = []; // { x, z, r }
  const places: { pos: THREE.Vector3; text: string }[] = []; // { pos, text }
  const windows: THREE.MeshBasicMaterial[] = []; // materials that glow at night

  function house(x: number, z: number, roof: string, label: string) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    mesh(new THREE.BoxGeometry(2.6, 1.9, 2.3), M('#FFF1DA'), 0, 0.95, 0, g);
    const r = mesh(new THREE.ConeGeometry(2.2, 1.5, 4), M(roof), 0, 2.65, 0, g);
    r.rotation.y = Math.PI / 4;
    mesh(new THREE.BoxGeometry(0.7, 1.1, 0.1), M('#B98556'), 0, 0.55, 1.16, g);
    const wm = B('#6B86B8');
    windows.push(wm);
    mesh(
      new THREE.BoxGeometry(0.5, 0.45, 0.08),
      wm,
      0.85,
      1.25,
      1.16,
      g,
    ).castShadow = false;
    mesh(
      new THREE.BoxGeometry(0.5, 0.45, 0.08),
      wm,
      -0.85,
      1.25,
      1.16,
      g,
    ).castShadow = false;
    obstacles.push({ x, z, r: 1.9 });
    if (label) places.push({ pos: new THREE.Vector3(x, 3.6, z), text: label });
    return g;
  }
  function library(x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    mesh(new THREE.BoxGeometry(4, 2.2, 2.8), M('#FFF8EC'), 0, 1.1, 0, g);
    mesh(new THREE.BoxGeometry(4.6, 0.25, 3.3), M('#6E8FD6'), 0, 2.3, 0, g);
    const r = mesh(
      new THREE.ConeGeometry(2.9, 1.2, 4),
      M('#6E8FD6'),
      0,
      3.0,
      0,
      g,
    );
    r.rotation.y = Math.PI / 4;
    r.scale.z = 0.75;
    for (const cx of [-1.5, 1.5])
      mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 2.2, 10),
        M('#E6D7BC'),
        cx,
        1.1,
        1.55,
        g,
      );
    mesh(new THREE.BoxGeometry(0.9, 1.3, 0.1), M('#B98556'), 0, 0.65, 1.41, g);
    obstacles.push({ x, z, r: 2.4 });
    places.push({ pos: new THREE.Vector3(x, 4.0, z), text: '도서관' });
  }
  let lighthouseBeam!: THREE.Mesh;
  let lighthouseLamp!: THREE.MeshBasicMaterial;
  function lighthouse(x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    const cols = ['#FFFFFF', '#E4775B', '#FFFFFF', '#E4775B'];
    cols.forEach((c, i) =>
      mesh(
        new THREE.CylinderGeometry(0.75 - i * 0.07, 0.8 - i * 0.07, 1, 16),
        M(c),
        0,
        0.5 + i,
        0,
        g,
      ),
    );
    lighthouseLamp = B('#FFE38A');
    mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.6, 12),
      lighthouseLamp,
      0,
      4.3,
      0,
      g,
    );
    mesh(new THREE.ConeGeometry(0.7, 0.6, 12), M('#2E2A26'), 0, 4.9, 0, g);
    const beamGeo = new THREE.ConeGeometry(1.4, 7, 16, 1, true);
    beamGeo.rotateZ(Math.PI / 2);
    beamGeo.translate(3.5, 0, 0);
    lighthouseBeam = new THREE.Mesh(
      beamGeo,
      B('#FFE38A', {
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    lighthouseBeam.position.set(0, 4.3, 0);
    lighthouseBeam.visible = false;
    g.add(lighthouseBeam);
    obstacles.push({ x, z, r: 1.1 });
    places.push({ pos: new THREE.Vector3(x, 5.6, z), text: '등대' });
  }
  function tent(x: number, z: number) {
    const t = mesh(
      new THREE.ConeGeometry(1.4, 1.8, 3),
      M('#F2B544'),
      x,
      0.9,
      z,
    );
    t.rotation.y = 0.4;
    obstacles.push({ x, z, r: 1.2 });
    places.push({ pos: new THREE.Vector3(x, 2.4, z), text: '내 텐트' });
  }
  function workshop(x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    mesh(new THREE.BoxGeometry(2.8, 1.3, 2.4), M('#E9C9A0'), 0, 0.65, 0, g);
    const pole = new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6);
    for (const [px, pz] of [
      [-1.5, -1.3],
      [1.5, -1.3],
      [-1.5, 1.3],
      [1.5, 1.3],
    ] as const)
      mesh(pole, M('#B98556'), px, 1.3, pz, g);
    mesh(new THREE.BoxGeometry(3.2, 0.1, 0.12), M('#B98556'), 0, 2.2, 1.3, g);
    mesh(new THREE.BoxGeometry(3.2, 0.1, 0.12), M('#B98556'), 0, 2.2, -1.3, g);
    for (let i = 0; i < 3; i++)
      mesh(
        new THREE.BoxGeometry(0.9, 0.18, 0.3),
        M('#C99A68'),
        1.9,
        0.09 + i * 0.19,
        0.6,
        g,
      );
    obstacles.push({ x, z, r: 1.9 });
    places.push({ pos: new THREE.Vector3(x, 3.0, z), text: '건설 중인 공방' });
  }
  const leafGeo = new THREE.IcosahedronGeometry(1, 0);
  function tree(x: number, z: number, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
    mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 1.2, 7),
      M('#9A6B45'),
      0,
      0.6,
      0,
      g,
    );
    const a = mesh(leafGeo, M('#5FA347'), 0, 1.7, 0, g);
    a.scale.set(1.0, 0.9, 1.0);
    const b = mesh(leafGeo, M('#6DB553'), 0.35, 2.3, 0.1, g);
    b.scale.setScalar(0.65);
    g.rotation.y = Math.random() * Math.PI;
    obstacles.push({ x, z, r: 0.7 * s });
  }
  function rock(x: number, z: number, s = 1) {
    const r = mesh(
      new THREE.DodecahedronGeometry(0.5 * s, 0),
      M('#B9B3A8'),
      x,
      0.25 * s,
      z,
    );
    r.rotation.set(Math.random(), Math.random(), Math.random());
    obstacles.push({ x, z, r: 0.55 * s });
  }
  function bush(x: number, z: number) {
    const b = mesh(
      new THREE.IcosahedronGeometry(0.55, 0),
      M('#7DBA5E'),
      x,
      0.4,
      z,
    );
    b.scale.set(1.2, 0.8, 1);
  }

  house(-6.2, -3.4, '#E4775B', '모모네 집');
  house(5.8, -4.2, '#F2B544', '단추네 집');
  house(-3.2, -8.6, '#9CC8F0', '느루네 집');
  library(2.2, -8.4);
  lighthouse(9.6, 3.2);
  tent(-8.6, 3.6);
  workshop(-3.6, 5.6);
  (
    [
      [-10.5, -2.5, 1.1],
      [-7, -9.5, 1],
      [7.5, -9, 1.2],
      [10.6, -3.5, 0.9],
      [-6.5, 8.6, 1],
      [3.4, 9.4, 1.1],
      [-11.2, 1.8, 0.8],
      [8.4, 7.2, 1],
      [0.2, -11.2, 0.9],
      [11.2, 0.3, 0.8],
    ] as const
  ).forEach(([x, z, s]) => {
    if (Math.hypot(x, z) < islandRadiusAt(x, z) - 0.8) tree(x, z, s);
  });
  (
    [
      [-1.5, 9.8, 1.2],
      [6.8, 1.0, 0.8],
      [-9.4, -6.2, 1],
      [4.2, -11.0, 0.9],
    ] as const
  ).forEach(([x, z, s]) => rock(x, z, s));
  (
    [
      [-4.8, 1.8],
      [4.6, -1.2],
      [-1.4, -5.2],
      [6.5, 9.0],
      [-9.5, 6.0],
      [9.0, -6.5],
    ] as const
  ).forEach(([x, z]) => bush(x, z));

  /* streak flower field (11 days) */
  {
    const flowerGeo = new THREE.IcosahedronGeometry(0.16, 0);
    const cols = ['#F7A8B8', '#FFFFFF', '#F2B544'].map(
      (c) => new THREE.Color(c),
    );
    const count = 11 * 6;
    const inst = new THREE.InstancedMesh(flowerGeo, M('#FFFFFF'), count);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const x = 2.6 + (i % 11) * 0.42 + (Math.random() - 0.5) * 0.25;
      const z = 4.2 + Math.floor(i / 11) * 0.42 + (Math.random() - 0.5) * 0.25;
      m4.makeTranslation(x, 0.18, z);
      inst.setMatrixAt(i, m4);
      inst.setColorAt(i, cols[i % 3]!);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    scene.add(inst);
    places.push({ pos: new THREE.Vector3(4.7, 1.0, 5.3), text: '꽃밭' });
  }

  return {
    obstacles,
    places,
    windows,
    waterMat,
    foam,
    lighthouseBeam,
    lighthouseLamp,
    mesh,
    B,
  };
}
