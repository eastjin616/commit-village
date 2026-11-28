import { owlPerch } from './owl';
import * as THREE from 'three';
import { bend } from './bend';
import { useModel } from './models';
import { landmarkDefinitions } from '../game/construction/construction';
import type {
  Landmark,
  LandmarkState,
} from '../game/construction/construction';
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
  const homes: {
    door: THREE.Vector3;
    setGlow: (amount: number) => void;
    syncWindow: () => void;
    setSmoke: (inside: boolean, elapsed: number, reduced: boolean) => void;
  }[] = [];

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 64;
  const haloContext = haloCanvas.getContext('2d');
  if (haloContext) {
    const gradient = haloContext.createRadialGradient(32, 32, 2, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.35)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    haloContext.fillStyle = gradient;
    haloContext.fillRect(0, 0, 64, 64);
  }
  const haloTexture = new THREE.CanvasTexture(haloCanvas);

  const smokeGeometry = new THREE.SphereGeometry(0.14, 7, 5);
  const smokeMaterials = Array.from({ length: 4 }, () =>
    B('#D8D8D2', { transparent: true, opacity: 0, depthWrite: false }),
  );
  let lanternGlow: THREE.MeshBasicMaterial;
  let lanternLight: THREE.PointLight;

  function house(x: number, z: number, roof: string, label: string) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    mesh(new THREE.BoxGeometry(2.6, 1.9, 2.3), M('#FFF1DA'), 0, 0.95, 0, g);
    const r = mesh(new THREE.ConeGeometry(2.2, 1.5, 4), M(roof), 0, 2.65, 0, g);
    r.rotation.y = Math.PI / 4;
    mesh(new THREE.BoxGeometry(0.7, 1.1, 0.1), M('#B98556'), 0, 0.55, 1.16, g);
    const wm = B('#6B86B8');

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
    useModel(
      label === '모모네 집'
        ? 'homeRed'
        : label === '단추네 집'
          ? 'homeBlue'
          : 'homeGreen',
      g,
    );
    // These panels stay outside the asynchronously replaced model group.
    const glow = B('#FFD27A', {
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    const halo = B('#FFD27A', {
      map: haloTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const pool = B('#FFD27A', {
      map: haloTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const makeWindow = (
      dx: number,
      y: number,
      dz: number,
      width: number,
      height: number,
    ) => {
      const group = new THREE.Group();
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        glow,
      );
      const bloom = new THREE.Mesh(
        new THREE.PlaneGeometry(width * 2.5, height * 2.5),
        halo,
      );
      bloom.position.z = 0.008;
      group.position.set(x + dx, y, z + dz);
      group.add(panel, bloom);
      scene.add(group);
      return group;
    };
    const fallbackPanels = [-0.85, 0.85].map((dx) =>
      makeWindow(dx, 1.25, 1.205, 0.48, 0.43),
    );
    const blue = label === '단추네 집';
    const modelPanels = blue
      ? [
          makeWindow(0, 2.51, 0.59, 0.18, 0.19),
          makeWindow(-0.35, 1.05, 0.55, 0.18, 0.22),
        ]
      : [
          makeWindow(0, 1.69, 1.21, 0.21, 0.22),
          ...[-0.65, 0.65].map((dx) => makeWindow(dx, 0.92, 1.19, 0.24, 0.28)),
        ];
    const syncWindow = () => {
      const loaded = !(g.children[0] instanceof THREE.Mesh);
      modelPanels.forEach((panel) => {
        panel.visible = loaded;
      });
      fallbackPanels.forEach((panel) => {
        panel.visible = !loaded;
      });
    };
    modelPanels.forEach((panel) => {
      panel.visible = false;
    });
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), pool);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(x, 0.08, z + 2.15);
    scene.add(puddle);
    const light = new THREE.PointLight('#FFD27A', 0, 4.5, 2);
    light.position.set(x, 1.2, z + 1.8);
    scene.add(light);
    const setGlow = (amount: number) => {
      glow.opacity = amount;
      halo.opacity = amount * 0.65;
      pool.opacity = amount * 0.3;
      light.intensity = amount * 1.6;
    };
    const chimney = mesh(
      new THREE.BoxGeometry(0.26, 0.65, 0.26),
      M('#A88C79'),
      x + 0.55,
      2.8,
      z - 0.3,
    );
    chimney.castShadow = true;
    const smoke = smokeMaterials.map((material) => {
      const puff = new THREE.Mesh(smokeGeometry, material);
      puff.position.set(x + 0.55, 3.15, z - 0.3);
      puff.visible = false;
      scene.add(puff);
      return puff;
    });
    const setSmoke = (inside: boolean, elapsed: number, reduced: boolean) => {
      smoke.forEach((puff, index) => {
        puff.visible = inside && (!reduced || index < 2);
        const phase = reduced
          ? 0.2 + index * 0.3
          : (elapsed * 0.12 + index / smoke.length) % 1;
        puff.position.y = 3.15 + phase * 0.9;
        puff.position.x = x + 0.55 + phase * 0.12;
        puff.scale.setScalar(0.65 + phase);
        smokeMaterials[index]!.opacity = (1 - phase) * 0.38;
      });
    };
    homes.push({
      setSmoke,
      door: new THREE.Vector3(x, 0, z + 2.45),
      setGlow,
      syncWindow,
    });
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
    useModel('library', g);
    obstacles.push({ x, z, r: 2.4 });
    return g;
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
    const body = new THREE.Group();
    for (const child of [...g.children]) {
      if (
        child !== lighthouseBeam &&
        !(child instanceof THREE.Mesh && child.material === lighthouseLamp)
      )
        body.add(child);
    }
    g.add(body);
    useModel('lighthouse', body);
    obstacles.push({ x, z, r: 1.1 });
    return g;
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
    mesh(
      new THREE.BoxGeometry(0.24, 0.3, 0.24),
      M('#80583D'),
      x + 1,
      0.25,
      z + 0.7,
    );
    lanternGlow = B('#FFD27A', {
      transparent: true,
      opacity: 0,
      toneMapped: false,
    });
    mesh(
      new THREE.BoxGeometry(0.19, 0.22, 0.19),
      lanternGlow,
      x + 1,
      0.33,
      z + 0.7,
    );
    lanternLight = new THREE.PointLight('#FFD27A', 0, 3, 2);
    lanternLight.position.set(x + 1, 0.5, z + 0.7);
    scene.add(lanternLight);
    obstacles.push({ x, z, r: 1.4 });
    places.push({ pos: new THREE.Vector3(x, 2.4, z), text: '내 텐트' });
  }
  function workshop(x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    const part = (
      geometry: THREE.BufferGeometry,
      color: string,
      px: number,
      py: number,
      pz: number,
    ) => {
      const body = mesh(
        geometry,
        bend(new THREE.MeshToonMaterial({ color })),
        px,
        py,
        pz,
        g,
      );
      const outline = new THREE.Mesh(
        geometry,
        B('#2E2A26', { side: THREE.BackSide }),
      );
      outline.scale.setScalar(1.045);
      body.add(outline);
      return body;
    };
    part(new THREE.BoxGeometry(2.2, 1.5, 1.8), '#E9C9A0', 0, 0.75, 0);
    for (const side of [-1, 1]) {
      const roof = part(
        new THREE.BoxGeometry(1.38, 0.16, 2.05),
        '#C87958',
        side * 0.58,
        1.78,
        0,
      );
      roof.rotation.z = side * -0.48;
    }
    part(new THREE.BoxGeometry(0.56, 0.95, 0.08), '#9A6B45', -0.55, 0.48, 0.94);
    part(new THREE.BoxGeometry(0.48, 0.45, 0.08), '#9CC8F0', 0.55, 0.94, 0.94);
    part(new THREE.BoxGeometry(0.78, 0.12, 0.38), '#B98556', 0.56, 0.48, 1.24);
    for (const px of [0.27, 0.85])
      part(new THREE.BoxGeometry(0.09, 0.48, 0.09), '#9A6B45', px, 0.24, 1.24);
    for (let i = 0; i < 3; i++) {
      const log = part(
        new THREE.CylinderGeometry(0.14, 0.14, 0.65, 8),
        '#9A6B45',
        -1.25,
        0.16 + i * 0.23,
        0.75,
      );
      log.rotation.z = Math.PI / 2;
    }
    useModel('workshop', g);
    obstacles.push({ x, z, r: 1.9 });
    return g;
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
    useModel(Math.abs(Math.round(x * 10)) % 2 ? 'treeA' : 'treeB', g);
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
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    r.position.set(0, 0.25 * s, 0);
    group.add(r);
    r.rotation.set(Math.random(), Math.random(), Math.random());
    const visual = new THREE.Group();
    group.add(visual);
    visual.add(r);
    visual.scale.setScalar(s);
    r.position.y = 0.25;
    useModel(Math.abs(Math.round(x * 10)) % 2 ? 'rockA' : 'rockB', visual);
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
  const libraryModel = library(2.2, -8.4);
  const lighthouseModel = lighthouse(9.6, 3.2);
  tent(-8.6, 3.6);
  const workshopModel = workshop(-3.6, 5.6);
  const plazaModel = new THREE.Group();
  plazaModel.position.set(6, 0, 5);
  scene.add(plazaModel);
  mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 0.18, 8),
    M('#B9B3A8'),
    0,
    0.09,
    0,
    plazaModel,
  );
  mesh(
    new THREE.CylinderGeometry(0.65, 0.8, 0.45, 12),
    M('#E6D7BC'),
    0,
    0.4,
    0,
    plazaModel,
  );
  mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.08, 12),
    M('#8FD3E0'),
    0,
    0.65,
    0,
    plazaModel,
  );
  useModel('plaza', plazaModel);
  obstacles.push({ x: 6, z: 5, r: 1.6 });
  const sites: Record<
    Landmark,
    { model: THREE.Group; sign: THREE.Group; scaffold: THREE.Group }
  > = {} as Record<
    Landmark,
    { model: THREE.Group; sign: THREE.Group; scaffold: THREE.Group }
  >;
  for (const [id, model] of Object.entries({
    workshop: workshopModel,
    library: libraryModel,
    lighthouse: lighthouseModel,
    plaza: plazaModel,
  }) as [Landmark, THREE.Group][]) {
    const sign = new THREE.Group(),
      scaffold = new THREE.Group();
    sign.position.copy(model.position);
    sign.scale.setScalar(1.6);
    scaffold.position.copy(model.position);
    scene.add(sign, scaffold);
    mesh(new THREE.BoxGeometry(0.12, 1, 0.12), M('#9A6B45'), 0, 0.5, 0, sign);
    mesh(
      new THREE.BoxGeometry(1.1, 0.55, 0.12),
      M('#E9C9A0'),
      0,
      1.15,
      0,
      sign,
    );
    for (const x of [-1, 1])
      for (const z of [-0.8, 0.8])
        mesh(
          new THREE.BoxGeometry(0.12, 2.2, 0.12),
          M('#9A6B45'),
          x,
          1.1,
          z,
          scaffold,
        );
    for (const z of [-0.8, 0.8])
      mesh(
        new THREE.BoxGeometry(2.2, 0.12, 0.12),
        M('#B98556'),
        0,
        1.8,
        z,
        scaffold,
      );
    useModel('scaffold', scaffold);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#E9C9A0';
      context.fillRect(0, 0, 512, 256);
      context.fillStyle = '#2E2A26';
      context.textAlign = 'center';
      context.font = 'bold 112px sans-serif';
      context.fillText(landmarkDefinitions[id].name, 256, 110, 490);
      context.fillText('예정지', 256, 235, 490);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      // 카메라를 향하는 스프라이트는 판 윗면과 겹쳐 윗줄이 가려진다. 판 앞면에 붙인다.
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(1.06, 0.53),
        bend(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 })),
      );
      label.position.set(0, 1.15, 0.065);
      sign.add(label);
    }
    sites[id] = { model, sign, scaffold };
  }
  function setLandmarks(states: Record<Landmark, LandmarkState>) {
    for (const id of Object.keys(sites) as Landmark[]) {
      const site = sites[id];
      site.sign.visible = states[id].kind === 'absent';
      site.scaffold.visible = states[id].kind === 'building';
      site.model.visible = states[id].kind === 'complete';
    }
  }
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

  const stumpGeometry = new THREE.CylinderGeometry(0.5, 0.58, 0.42, 9);
  const stump = mesh(
    stumpGeometry,
    bend(new THREE.MeshToonMaterial({ color: '#9A6B45' })),
    owlPerch.x,
    0.21,
    owlPerch.z,
  );
  const stumpOutline = new THREE.Mesh(
    stumpGeometry,
    B('#2E2A26', { side: THREE.BackSide }),
  );
  stumpOutline.scale.setScalar(1.06);
  stump.add(stumpOutline);
  const stumpTop = mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.025, 9),
    bend(new THREE.MeshToonMaterial({ color: '#D5AD79' })),
    owlPerch.x,
    0.425,
    owlPerch.z,
  );
  stumpTop.castShadow = false;
  obstacles.push(owlPerch);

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
      const x = 2.0 + (i % 11) * 0.22 + (Math.random() - 0.5) * 0.1;
      const z = 4.2 + Math.floor(i / 11) * 0.3 + (Math.random() - 0.5) * 0.1;
      m4.makeTranslation(x, 0.18, z);
      inst.setMatrixAt(i, m4);
      inst.setColorAt(i, cols[i % 3]!);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    scene.add(inst);
    places.push({ pos: new THREE.Vector3(3.1, 1.0, 5.0), text: '꽃밭' });
  }

  return {
    obstacles,
    setLantern: (amount: number) => {
      lanternGlow.opacity = amount;
      lanternLight.intensity = amount * 0.8;
    },
    landmarkModel: (id: Landmark) => sites[id].model,
    landmarkPosition: (id: Landmark) => sites[id].model.position,
    setLandmarks,
    places,
    homes,
    waterMat,
    foam,
    lighthouseBeam,
    lighthouseLamp,
    mesh,
    B,
  };
}
