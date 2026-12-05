import * as THREE from 'three';
import { bend } from '../world/bend';
import { avatarOptions, type Avatar } from './avatar';
import {
  HUMAN_SCALE,
  HUMAN_HEAD_SCALE,
  HUMAN_HEAD_Y,
} from './human-proportions';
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

  function human(avatar: Avatar) {
    const group = new THREE.Group();
    scene.add(group);
    group.scale.setScalar(HUMAN_SCALE);
    const body = new THREE.Group();
    group.add(body);
    const head = new THREE.Group();
    head.position.y = HUMAN_HEAD_Y;
    head.scale.setScalar(HUMAN_HEAD_SCALE);
    body.add(head);
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-0.36, 0.55, 0);
    armR.position.set(0.36, 0.55, 0);
    body.add(armL, armR);
    const footL = new THREE.Group();
    const footR = new THREE.Group();
    footL.position.set(-0.17, 0.1, 0.04);
    footR.position.set(0.17, 0.1, 0.04);
    group.add(footL, footR);
    const appearance = new THREE.Group();
    body.add(appearance);
    const person = {
      group,
      body,
      head,
      armL,
      armR,
      footL,
      footR,
      appearance,
      eyes: [] as THREE.Group[],
      phase: Math.random() * 6,
      blink: 1 + Math.random() * 3,
      hop: 0,
    };
    applyAvatar(person, avatar);
    return person;
  }
  type Human = ReturnType<typeof human>;
  function applyAvatar(person: Human, avatar: Avatar) {
    for (const container of [
      person.head,
      person.appearance,
      person.armL,
      person.armR,
      person.footL,
      person.footR,
    ]) {
      const geometries = new Set<THREE.BufferGeometry>();
      container.traverse((child) => {
        if (child instanceof THREE.Mesh) geometries.add(child.geometry);
      });
      container.clear();
      for (const geometry of geometries) geometry.dispose();
    }
    person.eyes.length = 0;
    const skin =
      avatarOptions.skin.find((item) => item.id === avatar.skin)?.color ??
      '#F5CBAF';
    const hair =
      avatarOptions.hairColor.find((item) => item.id === avatar.hairColor)
        ?.color ?? '#393238';
    const outfit =
      avatarOptions.outfitColor.find((item) => item.id === avatar.outfitColor)
        ?.color ?? '#E4775B';
    const skull = part(sph(0.62, 20, 16), skin, 0, 0, 0, person.head, 1.06);
    skull.scale.set(1.05, 0.92, 0.95);
    // The front edge sits above the eyes; tilting the cap lowers its back edge.
    const cap = part(
      new THREE.SphereGeometry(0.66, 24, 16, 0, Math.PI * 2, 0, 1.5),
      hair,
      0,
      0,
      0,
      person.head,
      1.04,
    );
    cap.rotation.x = -0.3;
    for (let i = -2; i <= 2; i++) {
      const fringe = part(
        sph(0.12, 12, 8),
        hair,
        i * 0.17,
        0.27,
        0.57 - Math.abs(i) * 0.025,
        person.head,
        0,
      );
      fringe.scale.set(1.15, 0.65, 0.55);
    }
    if (avatar.hair === 'bob') {
      const back = part(sph(0.53, 18, 14), hair, 0, -0.12, -0.18, person.head);
      back.scale.set(1.12, 0.92, 0.85);
      for (const side of [-1, 1]) {
        const sideHair = part(
          sph(0.23, 12, 10),
          hair,
          side * 0.5,
          -0.17,
          -0.03,
          person.head,
        );
        sideHair.scale.set(0.65, 1.6, 1.25);
      }
    } else if (avatar.hair === 'curly') {
      for (let i = 0; i < 9; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const curl = part(
          sph(0.17, 12, 10),
          hair,
          Math.cos(angle) * 0.47,
          0.36,
          Math.sin(angle) * 0.4,
          person.head,
        );
        curl.scale.set(1, 0.95, 1);
      }
    } else if (avatar.hair === 'ponytail') {
      const tail = part(sph(0.23, 14, 10), hair, 0, 0.45, -0.66, person.head);
      tail.scale.set(0.85, 1.5, 1.25);
      tail.rotation.x = -0.5;
      const tie = part(
        new THREE.TorusGeometry(0.14, 0.035, 8, 16),
        outfit,
        0,
        0.48,
        -0.48,
        person.head,
      );
      tie.rotation.x = 0.7;
    } else if (avatar.hair === 'pigtails') {
      for (const side of [-1, 1]) {
        const bunch = part(
          sph(0.22, 14, 10),
          hair,
          side * 0.65,
          -0.27,
          0.08,
          person.head,
        );
        bunch.scale.set(0.8, 1.55, 0.85);
        bunch.rotation.z = side * 0.18;
        const tie = part(
          new THREE.TorusGeometry(0.14, 0.03, 8, 16),
          outfit,
          side * 0.61,
          -0.04,
          0.08,
          person.head,
        );
        tie.rotation.x = Math.PI / 2;
      }
    } else if (avatar.hair === 'spiky') {
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const spike = part(
          new THREE.ConeGeometry(0.15, 0.36, 6),
          hair,
          Math.cos(angle) * 0.36,
          0.55,
          Math.sin(angle) * 0.36,
          person.head,
        );
        spike.rotation.z = -Math.cos(angle) * 0.45;
        spike.rotation.x = Math.sin(angle) * 0.45;
      }
    } else if (avatar.hair === 'long') {
      const back = part(sph(0.5, 16, 12), hair, 0, -0.4, -0.32, person.head);
      back.scale.set(1.05, 1.65, 0.48);
      for (const side of [-1, 1]) {
        const strand = part(
          sph(0.14, 12, 10),
          hair,
          side * 0.51,
          -0.35,
          0.1,
          person.head,
        );
        strand.scale.set(0.7, 3.4, 0.7);
      }
    }
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.22, 0.04, 0.55);
      person.head.add(eye);
      const pupil = mesh(sph(0.075, 12, 10), T('#2E2A26'), 0, 0, 0, eye);
      pupil.scale.set(
        0.8,
        avatar.face === 'sleepy' || avatar.face === 'smile' ? 0.35 : 1.1,
        0.5,
      );
      if (avatar.face === 'smile') pupil.rotation.z = side * 0.35;
      if (avatar.face === 'sparkle')
        mesh(sph(0.03, 8, 6), whiteMat, 0.02, 0.02, 0.04, eye);
      person.eyes.push(eye);
      if (avatar.accessory === 'glasses')
        mesh(
          new THREE.TorusGeometry(0.135, 0.022, 6, 18),
          T('#2E2A26'),
          side * 0.22,
          0.04,
          0.6,
          person.head,
        );
      const arm = side < 0 ? person.armL : person.armR;
      const sleeve = part(
        sph(0.11, 12, 10),
        outfitLayers(avatar.top, outfit).sleeve,
        0,
        0,
        0,
        arm,
        1.16,
      );
      sleeve.scale.set(0.8, 1.25, 0.8);
      part(sph(0.08, 10, 8), skin, 0, -0.12, 0, arm);
      const foot = side < 0 ? person.footL : person.footR;
      const shoe = part(
        sph(0.14, 12, 10),
        avatar.shoes === 'boots'
          ? '#755041'
          : avatar.shoes === 'slippers'
            ? outfit
            : '#F4E5C9',
        0,
        0,
        0,
        foot,
        1.14,
      );
      shoe.scale.set(1, avatar.shoes === 'boots' ? 1 : 0.7, 1.3);
    }
    const mouth = mesh(
      new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI),
      T('#2E2A26'),
      0,
      -0.13,
      0.58,
      person.head,
    );
    mouth.rotation.z = Math.PI;
    if (avatar.accessory === 'beanie') {
      const hat = part(
        new THREE.SphereGeometry(0.7, 20, 12, 0, Math.PI * 2, 0, 1.1),
        outfit,
        0,
        0.04,
        0,
        person.head,
      );
      hat.scale.y = 0.92;
    }
    if (avatar.accessory === 'headphones') {
      const band = part(
        new THREE.TorusGeometry(0.69, 0.035, 8, 24, Math.PI),
        outfit,
        0,
        0.06,
        0,
        person.head,
      );
      band.rotation.z = 0;
      for (const side of [-1, 1])
        part(sph(0.14, 10, 8), outfit, side * 0.68, 0.06, 0, person.head);
    }
    const layers = outfitLayers(avatar.top, outfit);
    const torso = part(sph(0.34), layers.shirt, 0, 0.5, 0, person.appearance);
    torso.scale.set(1, 0.95, 0.9);
    const bottom = part(
      avatar.bottom === 'skirt'
        ? new THREE.ConeGeometry(0.35, 0.35, 12)
        : sph(0.28),
      '#755041',
      0,
      0.27,
      0,
      person.appearance,
    );
    if (avatar.bottom !== 'skirt') bottom.scale.set(1, 0.6, 0.8);
    if (avatar.bottom === 'pants') {
      for (const side of [-1, 1]) {
        const leg = part(
          sph(0.12, 10, 8),
          '#755041',
          side * 0.16,
          0.16,
          0,
          person.appearance,
        );
        leg.scale.set(1, 1.4, 1);
      }
    }
    addTop(torso, avatar.top, outfit);
  }
  /**
   * 몸통(torso)과 같은 구의 일부를 살짝 큰 반지름으로 덧씌워 옷 조각이 몸에 붙어 보이게 한다.
   * three.js SphereGeometry 에서 phi=π/2 가 앞(+z), θ=0 이 위쪽이다.
   */
  function shell(
    color: string,
    radius: number,
    phiStart: number,
    phiLength: number,
    thetaStart: number,
    thetaLength: number,
    parent: THREE.Object3D,
  ) {
    const piece = mesh(
      new THREE.SphereGeometry(
        radius,
        24,
        12,
        phiStart,
        phiLength,
        thetaStart,
        thetaLength,
      ),
      T(color),
      0,
      0,
      0,
      parent,
    );
    piece.castShadow = false;
    return piece;
  }
  function addTop(torso: THREE.Object3D, top: Avatar['top'], outfit: string) {
    const R = 0.34;
    const front = Math.PI / 2;
    const dark = shade(outfit, 0.82);
    if (top === 'tee') {
      // 목둘레와 밑단 라인
      shell(
        dark,
        R * 1.015,
        0,
        Math.PI * 2,
        0.16 * Math.PI,
        0.05 * Math.PI,
        torso,
      );
      shell(
        dark,
        R * 1.015,
        0,
        Math.PI * 2,
        0.8 * Math.PI,
        0.05 * Math.PI,
        torso,
      );
    }
    if (top === 'hoodie') {
      // 앞주머니, 끈, 목 뒤로 넘긴 후드
      shell(
        dark,
        R * 1.03,
        front - 0.55,
        1.1,
        0.55 * Math.PI,
        0.22 * Math.PI,
        torso,
      );
      for (const side of [-1, 1]) {
        const cord = mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6),
          T('#FFF8EC'),
          side * 0.07,
          0.17,
          0.29,
          torso,
        );
        cord.rotation.x = -0.35;
        cord.castShadow = false;
      }
      const hood = part(
        new THREE.TorusGeometry(0.2, 0.085, 10, 20),
        outfit,
        0,
        0.3,
        -0.08,
        torso,
        1.08,
      );
      hood.rotation.x = Math.PI / 2 - 0.35;
      hood.scale.set(1, 1.05, 1);
    }
    if (top === 'overalls') {
      // 셔츠 위에 바지와 이어진 멜빵 작업복: 아랫부분 + 앞판 + 어깨끈 + 단추
      shell(
        outfit,
        R * 1.03,
        0,
        Math.PI * 2,
        0.58 * Math.PI,
        0.42 * Math.PI,
        torso,
      );
      shell(
        outfit,
        R * 1.03,
        front - 0.45,
        0.9,
        0.3 * Math.PI,
        0.3 * Math.PI,
        torso,
      );
      for (const side of [-1, 1]) {
        shell(
          outfit,
          R * 1.03,
          front + side * 0.36 - 0.07,
          0.14,
          0.08 * Math.PI,
          0.24 * Math.PI,
          torso,
        );
        shell(
          outfit,
          R * 1.03,
          front + Math.PI + side * 0.36 - 0.07,
          0.14,
          0.08 * Math.PI,
          0.55 * Math.PI,
          torso,
        );
        const button = mesh(
          sph(0.025, 8, 6),
          T('#2E2A26'),
          side * 0.11,
          0.14,
          0.3,
          torso,
        );
        button.castShadow = false;
      }
    }
    if (top === 'vest') {
      // 셔츠 위에 앞이 V자로 트인 니트 조끼 + 짙은 밑단 고무단
      shell(
        outfit,
        R * 1.03,
        front + 0.45,
        Math.PI * 2 - 0.9,
        0.14 * Math.PI,
        0.66 * Math.PI,
        torso,
      );
      // 앞 트임을 아래로 갈수록 좁혀 V자로 만든다.
      for (let step = 0; step < 10; step++) {
        const gap = 0.9 * (1 - (step + 1) / 10);
        const width = (0.9 - gap) / 2;
        for (const side of [-1, 1])
          shell(
            outfit,
            R * 1.03,
            side < 0 ? front - 0.45 : front + gap / 2,
            width,
            (0.2 + 0.032 * step) * Math.PI,
            0.033 * Math.PI,
            torso,
          );
      }
      shell(
        outfit,
        R * 1.03,
        front - 0.45,
        0.9,
        0.52 * Math.PI,
        0.28 * Math.PI,
        torso,
      );
      shell(
        dark,
        R * 1.045,
        0,
        Math.PI * 2,
        0.74 * Math.PI,
        0.07 * Math.PI,
        torso,
      );
    }
    if (top === 'cape') {
      // 티셔츠 위에 등 뒤로 늘어지는 망토 + 금색 여밈
      const cape = mesh(
        new THREE.SphereGeometry(
          R * 1.12,
          24,
          14,
          front + 0.75,
          Math.PI * 2 - 1.5,
          0.12 * Math.PI,
          0.78 * Math.PI,
        ),
        new THREE.MeshToonMaterial({
          color: dark,
          side: THREE.DoubleSide,
        }),
        0,
        -0.05,
        0,
        torso,
      );
      cape.scale.set(1.05, 1.3, 1.1);
      cape.castShadow = true;
      const clasp = mesh(sph(0.04, 10, 8), T('#E8C15A'), 0, 0.27, 0.16, torso);
      clasp.castShadow = false;
    }
  }
  function shade(color: string, amount: number): string {
    return `#${new THREE.Color(color).multiplyScalar(amount).getHexString()}`;
  }
  /** 겹쳐 입는 상의(조끼·멜빵)는 안에 받쳐 입은 셔츠 색을 몸통·소매에 쓴다. */
  function outfitLayers(top: Avatar['top'], outfit: string) {
    const layered = top === 'overalls' || top === 'vest';
    const shirt = layered
      ? outfit.toUpperCase() === '#F4E5C9'
        ? '#FFFFFF'
        : '#F4E5C9'
      : outfit;
    return { shirt, sleeve: shirt };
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
  type Critter = ReturnType<typeof critter> | Human;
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

  return { critter, human, applyAvatar, owl, animateWalk, faceTowards };
}
