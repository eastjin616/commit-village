import * as THREE from 'three';
import { gameKey } from '../game/input';
import {
  moveMapSelection,
  seaLayout,
  type islandSummary,
} from '../game/sea-map';
import { safeText } from '../game/dialogue';

type Summary = ReturnType<typeof islandSummary>;
type Options = {
  islands: readonly Summary[];
  bridges: readonly [number, number][];
  current: number;
  sea: string;
  forced: boolean;
  onChoose: (index: number) => void;
  onClose: () => void;
};

export function openSeaMap(options: Options): () => void {
  const root = document.createElement('div');
  root.className = 'sea-map';
  root.style.backgroundColor = options.sea;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', '바다 지도');
  const stage = document.createElement('div');
  stage.className = 'sea-map-stage';
  const labels = document.createElement('div');
  labels.className = 'sea-map-labels';
  const card = document.createElement('section');
  card.className = 'panel sea-map-card';
  const heading = document.createElement('h1');
  const details = document.createElement('p');
  const enter = document.createElement('button');
  enter.className = 'btn sea-map-enter';
  enter.type = 'button';
  const close = document.createElement('button');
  close.className = 'sea-map-close';
  close.type = 'button';
  close.textContent = '닫기 · Esc';
  close.hidden = options.forced;
  const title = document.createElement('div');
  title.className = 'sea-map-title';
  title.textContent = '바다 지도';
  card.append(heading, details, enter, close);
  stage.append(labels, title);
  root.append(stage, card);
  document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.sea);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
  camera.position.set(0, 18, 17);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x719777, 2));
  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(-5, 12, 8);
  scene.add(light);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshToonMaterial({ color: options.sea }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.8;
  scene.add(water);
  const positions = seaLayout(options.islands.length);
  // 잔물결: 섬 둘레로 퍼지는 거품 고리와 바다 위를 천천히 흐르는 물결 무늬.
  const foamMaterials: THREE.MeshBasicMaterial[] = [];
  const foams: { mesh: THREE.Mesh; base: number; phase: number }[] = [];
  positions.forEach((position, index) => {
    const base = options.islands[index]?.size ?? 1;
    for (let k = 0; k < 2; k++) {
      const material = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      foamMaterials.push(material);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1, 1.08, 32),
        material,
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(position.x, -0.78, position.y);
      ring.scale.setScalar(base * 1.15);
      scene.add(ring);
      foams.push({ mesh: ring, base, phase: k / 2 });
    }
  });
  const waveMaterial = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const waveGeometry = new THREE.PlaneGeometry(0.7, 0.07);
  const waves: { mesh: THREE.Mesh; x: number; speed: number }[] = [];
  let waveSeed = 7;
  const nextRandom = () => {
    waveSeed = (waveSeed * 1664525 + 1013904223) >>> 0;
    return waveSeed / 4294967296;
  };
  for (let i = 0; i < 48; i++) {
    const wave = new THREE.Mesh(waveGeometry, waveMaterial);
    wave.rotation.x = -Math.PI / 2;
    const x = (nextRandom() - 0.5) * 36;
    wave.position.set(x, -0.79, (nextRandom() - 0.5) * 26);
    wave.scale.x = 0.6 + nextRandom() * 0.9;
    scene.add(wave);
    waves.push({ mesh: wave, x, speed: 0.15 + nextRandom() * 0.2 });
  }
  const groups: THREE.Group[] = [];
  const labelButtons: HTMLButtonElement[] = [];
  const brown = new THREE.MeshToonMaterial({ color: '#b48a62' });
  const grass = new THREE.MeshToonMaterial({ color: '#9bd17a' });
  const trunk = new THREE.MeshToonMaterial({ color: '#805d46' });
  const leaves = new THREE.MeshToonMaterial({ color: '#6da66b' });
  const building = new THREE.MeshToonMaterial({ color: '#fff0d3' });
  const roof = new THREE.MeshToonMaterial({ color: '#d88068' });
  const outline = new THREE.MeshBasicMaterial({
    color: '#2e2a26',
    side: THREE.BackSide,
  });
  const add = (
    group: THREE.Group,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  options.bridges.forEach(([a, b]) => {
    const from = positions[a],
      to = positions[b];
    if (!from || !to) return;
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(from.x, -0.1, from.y),
      new THREE.Vector3(to.x, -0.1, to.y),
    ]);
    const line = new THREE.Line(
      geometry,
      new THREE.LineDashedMaterial({
        color: '#76553f',
        dashSize: 0.35,
        gapSize: 0.18,
      }),
    );
    line.computeLineDistances();
    scene.add(line);
  });
  options.islands.forEach((item, index) => {
    const position = positions[index];
    if (!position) return;
    const group = new THREE.Group();
    group.position.set(position.x, 0, position.y);
    add(group, new THREE.CylinderGeometry(1, 0.85, 0.42, 9), brown, 0, 0, 0);
    add(group, new THREE.CylinderGeometry(1.02, 1, 0.16, 9), grass, 0, 0.29, 0);
    const border = add(
      group,
      new THREE.CylinderGeometry(1, 0.85, 0.48, 9),
      outline,
      0,
      0.05,
      0,
    );
    border.scale.setScalar(1.1);
    border.name = 'outline';
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3 + 0.4;
      const x = Math.cos(angle) * 0.65,
        z = Math.sin(angle) * 0.65;
      add(
        group,
        new THREE.CylinderGeometry(0.055, 0.07, 0.38, 5),
        trunk,
        x,
        0.55,
        z,
      );
      add(group, new THREE.ConeGeometry(0.22, 0.55, 6), leaves, x, 0.94, z);
    }
    for (let i = 0; i < item.landmarksDone; i++) {
      const x = ((i % 2) - 0.5) * 0.48,
        z = (Math.floor(i / 2) - 0.5) * 0.48;
      add(group, new THREE.BoxGeometry(0.3, 0.33, 0.3), building, x, 0.53, z);
      const top = add(
        group,
        new THREE.ConeGeometry(0.25, 0.22, 4),
        roof,
        x,
        0.8,
        z,
      );
      top.rotation.y = Math.PI / 4;
    }
    scene.add(group);
    groups.push(group);
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'sea-map-label';
    label.textContent = `${item.unreadRumors ? '! ' : ''}${safeText(item.name)} · 커밋 ${item.commits}${item.streak ? ` · ${item.streak}일 연속` : ''}`;
    label.addEventListener('pointerenter', () => select(index));
    label.addEventListener('focus', () => select(index));
    label.addEventListener('click', () => select(index));
    label.addEventListener('dblclick', () => choose(index));
    labels.append(label);
    labelButtons.push(label);
  });
  let selected = Math.max(
    0,
    Math.min(options.current, options.islands.length - 1),
  );
  let frame = 0;
  let closed = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function select(index: number) {
    const item = options.islands[index];
    if (!item) return;
    selected = index;
    heading.textContent = safeText(item.name);
    details.textContent = `${item.lastCommitLabel === '커밋 없음' ? '마지막 커밋 없음' : `마지막 커밋 ${item.lastCommitLabel}`}\n최근 30일 커밋 ${item.commits}\n건물 ${item.landmarksDone}/4\n새 소문 ${item.unreadRumors}`;
    enter.textContent = index === options.current ? '돌아가기' : '섬으로 가기';
    labelButtons.forEach((label, i) =>
      label.setAttribute('aria-pressed', String(i === index)),
    );
    groups.forEach((group, i) => {
      const border = group.getObjectByName('outline');
      if (border) border.visible = i === index;
      group.scale.setScalar(
        (options.islands[i]?.size ?? 1) * (i === index ? 1.08 : 1),
      );
    });
  }
  function dispose() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', keydown, true);
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    renderer.dispose();
    root.remove();
    options.onClose();
  }
  function choose(index: number) {
    options.onChoose(index);
    dispose();
  }
  function keydown(event: KeyboardEvent) {
    const key = gameKey(event);
    event.stopImmediatePropagation();
    if (
      key &&
      [
        'arrowup',
        'arrowdown',
        'arrowleft',
        'arrowright',
        'enter',
        'escape',
      ].includes(key)
    )
      event.preventDefault();
    if (key === 'tab') {
      event.preventDefault();
      const controls = [
        ...labelButtons,
        enter,
        ...(options.forced ? [] : [close]),
      ];
      const active = controls.findIndex(
        (control) => control === document.activeElement,
      );
      const next =
        (active + (event.shiftKey ? -1 : 1) + controls.length) %
        controls.length;
      controls[next]?.focus();
    } else if (key?.startsWith('arrow'))
      select(moveMapSelection(selected, key, positions));
    else if (key === 'enter' && !event.repeat) {
      if (event.target === close && !options.forced) dispose();
      else choose(selected);
    } else if (key === 'escape' && !options.forced) dispose();
  }
  function resize() {
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const maxX = Math.max(3, ...positions.map((p) => Math.abs(p.x) + 2));
    const maxY = Math.max(3, ...positions.map((p) => Math.abs(p.y) + 2.6));
    const extent = Math.max(maxY * 1.15, maxX / (width / height));
    camera.left = (-extent * width) / height;
    camera.right = (extent * width) / height;
    camera.top = extent;
    camera.bottom = -extent;
    camera.updateProjectionMatrix();
  }
  function hit(event: PointerEvent | MouseEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(groups, true)[0];
    if (!hit) return -1;
    return groups.findIndex((group) => {
      let node: THREE.Object3D | null = hit.object;
      while (node && node !== group) node = node.parent;
      return node === group;
    });
  }
  renderer.domElement.addEventListener('pointermove', (event) => {
    const index = hit(event);
    if (index >= 0) select(index);
  });
  renderer.domElement.addEventListener('click', (event) => {
    const index = hit(event);
    if (index >= 0) select(index);
  });
  renderer.domElement.addEventListener('dblclick', (event) => {
    const index = hit(event);
    if (index >= 0) choose(index);
  });
  enter.addEventListener('click', () => choose(selected));
  close.addEventListener('click', dispose);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const project = new THREE.Vector3();
  function render(time: number) {
    const seconds = time * 0.001;
    foams.forEach(({ mesh, base, phase }) => {
      const t = reduced.matches ? 0.4 : (seconds / 3.2 + phase) % 1;
      mesh.scale.setScalar(base * (1.1 + t * 0.55));
      (mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - t);
    });
    if (!reduced.matches)
      waves.forEach((wave) => {
        // 오른쪽으로 흐르다가 반대편에서 다시 나온다.
        const x = ((wave.x + seconds * wave.speed + 18) % 36) - 18;
        wave.mesh.position.x = x;
      });
    groups.forEach((group, index) => {
      group.position.y = reduced.matches
        ? 0
        : Math.sin(time * 0.001 + index) * 0.08;
      project
        .copy(group.position)
        .add(new THREE.Vector3(0, -0.35, 1.3))
        .project(camera);
      const label = labelButtons[index];
      if (label) {
        const half = label.offsetWidth / 2;
        const x = ((project.x + 1) / 2) * stage.clientWidth;
        label.style.left = `${Math.max(half, Math.min(stage.clientWidth - half, x))}px`;
        label.style.top = `${(1 - project.y) * 50}%`;
      }
    });
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', keydown, true);
  resize();
  select(selected);
  enter.focus();
  frame = requestAnimationFrame(render);
  return dispose;
}
