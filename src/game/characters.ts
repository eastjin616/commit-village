import * as THREE from 'three';
import { bend } from '../world/bend';
export function createCharacters(
  scene: THREE.Scene,
  mesh: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x?: number,
    y?: number,
    z?: number,
    parent?: THREE.Object3D,
  ) => THREE.Mesh,
  B: (
    color: THREE.ColorRepresentation,
    opts?: THREE.MeshBasicMaterialParameters,
  ) => THREE.MeshBasicMaterial,
  reduceMotion: () => boolean,
) {
  const toonGrad = (() => {
    const t = new THREE.DataTexture(
      new Uint8Array([150, 210, 255]),
      3,
      1,
      THREE.RedFormat,
    );
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  })();
  const toonCache = new Map<string, THREE.MeshToonMaterial>();
  function T(color: string) {
    if (!toonCache.has(color))
      toonCache.set(
        color,
        bend(new THREE.MeshToonMaterial({ color, gradientMap: toonGrad })),
      );
    return toonCache.get(color)!;
  }
  const outlineMat = B('#2E2A26', { side: THREE.BackSide });
  const whiteMat = B('#FFFFFF');
  const blushMat = B('#F79AAE');
  function part(
    geo: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D,
    ol = 1.08,
  ) {
    const m = mesh(geo, T(color), x, y, z, parent);
    if (ol) {
      const o = new THREE.Mesh(geo, outlineMat);
      o.scale.setScalar(ol);
      m.add(o);
    }
    return m;
  }
  const sph = (r: number, w = 20, h = 16) => new THREE.SphereGeometry(r, w, h);
  function critter({
    color,
    inner = '#FFC2CF',
    ears,
    glasses,
    hat,
  }: {
    color: string;
    inner?: string;
    ears: 'cat' | 'bear' | 'bunny';
    glasses?: boolean;
    hat?: string;
  }) {
    const g = new THREE.Group();
    scene.add(g);
    const body = new THREE.Group();
    g.add(body);

    const footGeo = sph(0.14, 14, 10);
    const footL = part(footGeo, color, -0.17, 0.1, 0.04, g, 1.14);
    footL.scale.set(1, 0.7, 1.3);
    const footR = part(footGeo, color, 0.17, 0.1, 0.04, g, 1.14);
    footR.scale.set(1, 0.7, 1.3);

    const torso = part(sph(0.34), color, 0, 0.5, 0, body);
    torso.scale.set(1, 0.95, 0.9);
    const belly = mesh(sph(0.22, 16, 12), T('#FFF8EC'), 0, 0.46, 0.18, body);
    belly.scale.set(1, 1, 0.5);
    belly.castShadow = false;
    const armGeo = sph(0.11, 12, 10);
    const armL = part(armGeo, color, -0.36, 0.55, 0, body, 1.16);
    armL.scale.set(0.8, 1.25, 0.8);
    const armR = part(armGeo, color, 0.36, 0.55, 0, body, 1.16);
    armR.scale.set(0.8, 1.25, 0.8);

    const head = new THREE.Group();
    head.position.y = 1.22;
    body.add(head);
    const skull = part(sph(0.62, 28, 20), color, 0, 0, 0, head, 1.06);
    skull.scale.set(1.05, 0.92, 0.95);

    const eyes: THREE.Group[] = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(0.22 * s, 0.04, 0.55);
      head.add(e);
      const pupil = mesh(sph(0.085, 14, 12), T('#2E2A26'), 0, 0, 0, e);
      pupil.scale.set(0.85, 1.15, 0.6);
      pupil.castShadow = false;
      const hl = mesh(sph(0.03, 8, 6), whiteMat, 0.03, 0.045, 0.045, e);
      hl.castShadow = false;
      eyes.push(e);
    }
    for (const s of [-1, 1]) {
      const b = mesh(sph(0.1, 12, 8), blushMat, 0.38 * s, -0.1, 0.47, head);
      b.scale.set(1, 0.55, 0.4);
      b.castShadow = false;
    }
    const mouth = mesh(
      new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI),
      T('#2E2A26'),
      0,
      -0.1,
      0.585,
      head,
    );
    mouth.rotation.z = Math.PI;
    mouth.castShadow = false;

    if (ears === 'cat') {
      for (const s of [-1, 1]) {
        const e = part(
          new THREE.ConeGeometry(0.2, 0.36, 12),
          color,
          0.36 * s,
          0.5,
          -0.02,
          head,
          1.1,
        );
        e.rotation.z = -0.4 * s;
        const i = mesh(
          new THREE.ConeGeometry(0.11, 0.2, 10),
          T(inner),
          0,
          -0.04,
          0.09,
          e,
        );
        i.castShadow = false;
      }
      const tail = part(
        new THREE.CapsuleGeometry(0.07, 0.36, 4, 8),
        color,
        0,
        0.5,
        -0.36,
        body,
        1.18,
      );
      tail.rotation.x = -0.9;
    } else if (ears === 'bunny') {
      for (const s of [-1, 1]) {
        const e = part(
          new THREE.CapsuleGeometry(0.12, 0.5, 6, 10),
          color,
          0.2 * s,
          0.78,
          -0.05,
          head,
          1.1,
        );
        e.rotation.z = -0.18 * s;
        const i = mesh(
          new THREE.CapsuleGeometry(0.06, 0.38, 4, 8),
          T(inner),
          0,
          0,
          0.08,
          e,
        );
        i.scale.z = 0.5;
        i.castShadow = false;
      }
      part(sph(0.14, 12, 10), '#FFFFFF', 0, 0.4, -0.33, body, 1.12);
    } else if (ears === 'bear') {
      for (const s of [-1, 1]) {
        const e = part(sph(0.18, 14, 10), color, 0.42 * s, 0.42, 0, head, 1.1);
        const i = mesh(sph(0.1, 12, 8), T(inner), 0, 0, 0.11, e);
        i.scale.z = 0.4;
        i.castShadow = false;
      }
      part(sph(0.1, 10, 8), color, 0, 0.4, -0.33, body, 1.15);
    }
    if (glasses) {
      for (const s of [-1, 1]) {
        const ring = mesh(
          new THREE.TorusGeometry(0.135, 0.022, 6, 18),
          T('#2E2A26'),
          0.22 * s,
          0.04,
          0.6,
          head,
        );
        ring.castShadow = false;
      }
    }
    if (hat) {
      const beret = part(sph(0.42, 20, 12), hat, 0.08, 0.5, -0.02, head, 1.06);
      beret.scale.set(1, 0.35, 1);
      beret.rotation.z = -0.25;
      part(
        new THREE.CylinderGeometry(0.035, 0.035, 0.12, 6),
        hat,
        0.12,
        0.66,
        -0.02,
        head,
        1.3,
      );
    }
    return {
      group: g,
      body,
      head,
      footL,
      footR,
      armL,
      armR,
      eyes,
      phase: Math.random() * 6,
      blink: 1 + Math.random() * 3,
      hop: 0,
    };
  }

  function owl() {
    const group = new THREE.Group();
    scene.add(group);
    const head = new THREE.Group();
    group.add(head);
    const body = part(sph(0.55), '#94674E', 0, 0.55, 0, head);
    body.scale.set(1, 1.1, 0.8);
    const belly = part(sph(0.37), '#F4E5C9', 0, 0.38, 0.32, head, 0);
    belly.scale.set(1, 0.8, 0.35);
    for (const side of [-1, 1]) {
      const ear = part(
        new THREE.ConeGeometry(0.13, 0.28, 10),
        '#94674E',
        side * 0.37,
        1.04,
        0,
        head,
      );
      ear.rotation.z = -side * 0.3;
      const eye = part(sph(0.22), '#F4E5C9', side * 0.23, 0.74, 0.37, head);
      eye.scale.z = 0.45;
      const pupil = part(
        sph(0.09),
        '#2E2A26',
        side * 0.23,
        0.74,
        0.48,
        head,
        0,
      );
      pupil.scale.z = 0.6;
    }
    const beak = part(
      new THREE.ConeGeometry(0.09, 0.18, 4),
      '#D69B51',
      0,
      0.58,
      0.5,
      head,
    );
    beak.rotation.z = Math.PI;
    return { group, head };
  }
  type Critter = ReturnType<typeof critter>;
  function animateWalk(
    c: Critter,
    moving: boolean,
    dt: number,
    speedScale = 1,
  ) {
    c.phase += dt * (moving ? 12 * speedScale : 2.2);
    const s = Math.sin(c.phase);
    if (moving) {
      c.footL.position.z = 0.04 + s * 0.14;
      c.footR.position.z = 0.04 - s * 0.14;
      c.footL.position.y = 0.1 + Math.max(0, s) * 0.06;
      c.footR.position.y = 0.1 + Math.max(0, -s) * 0.06;
      c.armL.position.z = -s * 0.12;
      c.armR.position.z = s * 0.12;
    } else {
      c.footL.position.z = c.footR.position.z = 0.04;
      c.footL.position.y = c.footR.position.y = 0.1;
      c.armL.position.z = c.armR.position.z = 0;
    }
    let y = reduceMotion() ? 0 : moving ? Math.abs(s) * 0.1 : 0;
    const breath = reduceMotion() || moving ? 1 : 1 + s * 0.025;
    c.body.scale.set(1 + (1 - breath) * 0.5, breath, 1 + (1 - breath) * 0.5);
    if (c.hop > 0) {
      c.hop = Math.max(0, c.hop - dt);
      if (!reduceMotion()) y += Math.sin((c.hop / 0.35) * Math.PI) * 0.35;
    }
    c.body.position.y = y;
    c.head.rotation.z =
      moving && !reduceMotion()
        ? Math.sin(c.phase * 0.5) * 0.07
        : c.head.rotation.z * 0.9;
    c.blink -= dt;
    const closed = c.blink > 0 && c.blink < 0.12;
    if (c.blink <= 0) c.blink = 2 + Math.random() * 3;
    for (const e of c.eyes) e.scale.y = closed ? 0.12 : 1;
  }
  function faceTowards(c: Critter, dx: number, dz: number, dt: number) {
    const target = Math.atan2(dx, dz);
    let diff = target - c.group.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    c.group.rotation.y += diff * Math.min(1, dt * 12);
  }

  return { critter, owl, animateWalk, faceTowards };
}
