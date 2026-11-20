import * as THREE from 'three';
import { createIsland } from './world/island';
import { nextTime, themes, type TimeOfDay } from './world/timeOfDay';
import { createCharacters } from './game/characters';
import { keyDirection, resolve } from './game/movement';
import { createLabels, residentLabel } from './ui/labels';
import { createHud } from './ui/hud';
import { loadEvents } from './game/events-loader';
import { knownRumors } from './game/rumors';
import { resources } from './game/resources';
import { browserStorage, loadSave, saveProgress } from './game/save';
import { createDialog } from './ui/dialog';
import { createRecap } from './ui/recap';
import { onboarding } from './ui/onboarding';

async function start(): Promise<void> {
  if (window.village) {
    const folder = await window.village.getOnboardingFolder();
    if (folder || !(await window.village.getRepos()).length)
      await onboarding(window.village, folder);
  }
  const loaded = await loadEvents();
  let allIslands = loaded.data.islands;
  let island =
    allIslands.find(
      (item) => item.name === localStorage.getItem('cv-selected-island'),
    ) ??
    allIslands[0] ??
    (() => {
      throw new Error('섬 데이터가 없습니다.');
    })();
  const storage = browserStorage();
  const progress = loadSave(storage);
  const now = new Date().toISOString();
  const debugHash =
    window.village ||
    import.meta.env.DEV ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
      ? location.hash
      : '';
  let totals = resources(island.events);
  const recap = createRecap(
    island,
    progress.lastVisitAt,
    now,
    ['#play', '#talk=momo', '#night'].includes(debugHash),
  );
  progress.lastVisitAt = now;
  saveProgress(progress, storage);
  const rumorKey = (name: string, id: string) => `${island.name}:${name}:${id}`;
  const bugKey = (id: string) => `${island.name}:${id}`;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    0.1,
    300,
  );
  const offset = new THREE.Vector3(0, 13, 15);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9bd17a, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 1,
    far: 60,
  });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(sun.target);
  const world = createIsland(scene);
  const { critter, animateWalk, faceTowards } = createCharacters(
    scene,
    world.mesh,
    world.B,
    () => reduceMotion.matches,
  );
  const player = critter({ color: '#FFE38A', ears: 'bear', hat: '#E4775B' });
  player.group.scale.setScalar(1.05);
  player.group.position.set(0, 0, 2);
  const labels = createLabels(camera);
  const villagers = [
    {
      name: '모모',
      personality: 'chatty',
      color: '#F7A8B8',
      ears: 'cat',
      home: [-4, -1],
      speed: 1.6,
    },
    {
      name: '단추',
      personality: 'careful',
      color: '#9CC8F0',
      ears: 'bear',
      glasses: true,
      home: [6, 1],
      speed: 1.6,
    },
    {
      name: '느루',
      personality: 'lazy',
      color: '#C6E6A4',
      ears: 'bunny',
      home: [-2, 2.5],
      speed: 1,
    },
  ] as const;
  const residents = villagers.map((data) => {
    const c = critter(data);
    c.group.position.set(data.home[0], 0, data.home[1]);
    return {
      ...c,
      ...data,
      label: labels.create(data.name),
      target: null as THREE.Vector3 | null,
      wait: 1 + Math.random() * 2,
    };
  });
  const places = world.places.map((place) => ({
    ...place,
    label: labels.create(place.text, true),
  }));
  let time: TimeOfDay = debugHash === '#night' ? 'night' : 'day';
  const hud = createHud(() => changeTime(), island.name, loaded.sample);
  const updateResources = () =>
    hud.setResources(
      totals.wood,
      totals.stone + progress.bonusStone,
      totals.books,
    );
  updateResources();
  let rumors = knownRumors(
    island.events,
    villagers.map((v) => v.name),
    new Date().toISOString(),
  );
  let talking: (typeof residents)[number] | null = null;
  const dialog = createDialog(island.name, (id) => {
    if (!talking) return;
    const key = rumorKey(talking.name, id);
    if (!progress.readRumors.includes(key)) progress.readRumors.push(key);
    saveProgress(progress, storage);
  });
  if (debugHash === '#talk=momo') {
    const momo = residents[0];
    if (momo) {
      player.group.position
        .copy(momo.group.position)
        .add(new THREE.Vector3(0, 0, 1.5));
      talking = momo;
      dialog.open(
        momo.name,
        momo.personality,
        rumors[momo.name] ?? [],
        island.idleDays ?? 0,
      );
    }
  }
  let bugs: { event: (typeof island.events)[number]; mesh: THREE.Mesh }[] = [];
  function updateBugs() {
    bugs.forEach(({ mesh }) => {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(
        (material) => material.dispose(),
      );
    });
    const bugEvents = island.events
      .filter((event) => event.type === 'fix')
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 3);
    bugs = bugEvents
      .filter((event) => !progress.caughtBugs.includes(bugKey(event.id)))
      .map((event, i) => {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 8),
          new THREE.MeshToonMaterial({ color: '#8865a8' }),
        );
        mesh.scale.set(1, 0.65, 1.3);
        mesh.position.set(-2 + i * 2, 0.3, 4);
        scene.add(mesh);
        return { event, mesh };
      });
  }
  updateBugs();
  const prompt = document.createElement('button');
  prompt.id = 'prompt';
  prompt.hidden = true;
  document.body.append(prompt);
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.hidden = true;
  document.body.append(toast);
  function applyIsland(next: typeof island) {
    island = next;
    hud.setIsland(island.name);
    dialog.setIsland(island.name);
    totals = resources(island.events);
    updateResources();
    rumors = knownRumors(
      island.events,
      villagers.map((v) => v.name),
      new Date().toISOString(),
    );
    updateBugs();
    dialog.close();
    talking = null;
  }
  if (allIslands.length > 1) {
    const select = document.createElement('select');
    select.setAttribute('aria-label', '섬 선택');
    for (const item of allIslands) {
      const option = document.createElement('option');
      option.value = item.name;
      option.textContent = item.name;
      select.append(option);
    }
    select.value = island.name;
    select.onchange = () => {
      const next = allIslands.find((item) => item.name === select.value);
      if (next) {
        localStorage.setItem('cv-selected-island', next.name);
        applyIsland(next);
      }
    };
    document.getElementById('hud')?.append(select);
  }
  window.village?.onEventsUpdated((data) => {
    allIslands = data.islands;
    const next = allIslands.find((item) => item.name === island.name);
    if (next) applyIsland(next);
    toast.textContent = '방금 커밋이 들어왔어!';
    toast.hidden = false;
    window.setTimeout(() => {
      toast.hidden = true;
    }, 2500);
  });
  function interact() {
    if (recap.isOpen()) return;
    if (dialog.isOpen()) {
      dialog.advance();
      return;
    }
    const nearResident = residents.find(
      (v) => v.group.position.distanceTo(player.group.position) < 2.2,
    );
    if (nearResident) {
      talking = nearResident;
      dialog.open(
        nearResident.name,
        nearResident.personality,
        rumors[nearResident.name] ?? [],
        island.idleDays ?? 0,
      );
      return;
    }
    const bug = bugs.find(
      (b) =>
        b.mesh.visible && b.mesh.position.distanceTo(player.group.position) < 2,
    );
    if (bug) {
      bug.mesh.visible = false;
      progress.caughtBugs.push(bugKey(bug.event.id));
      progress.bonusStone++;
      saveProgress(progress, storage);
      updateResources();
      toast.textContent = '벌레를 잡았어! 돌 +1';
      toast.hidden = false;
      window.setTimeout(() => {
        toast.hidden = true;
      }, 2500);
    }
  }
  prompt.addEventListener('click', interact);
  function applyTime(): void {
    const t = themes[time];
    scene.background = new THREE.Color(t.sky);
    scene.fog = new THREE.Fog(t.fog, 40, 90);
    world.waterMat.color.set(t.sea);
    hemi.color.set(t.hemiSky);
    hemi.groundColor.set(t.hemiGround);
    hemi.intensity = t.hemiI;
    sun.color.set(t.sun);
    sun.intensity = t.sunI;
    world.windows.forEach((w) => w.color.set(t.night ? '#FFD36B' : '#6B86B8'));
    world.lighthouseBeam.visible = t.night;
    world.lighthouseLamp.color.set(t.night ? '#FFF1A8' : '#FFE38A');
    hud.setTime(time);
  }
  function changeTime(): void {
    time = nextTime(time);
    applyTime();
  }
  applyTime();
  const keys = new Set<string>();
  let target: THREE.Vector3 | null = null;
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (
      [
        'w',
        'a',
        's',
        'd',
        'arrowup',
        'arrowdown',
        'arrowleft',
        'arrowright',
      ].includes(key)
    ) {
      keys.add(key);
      target = null;
      event.preventDefault();
    }
    if ((key === 'e' || key === 'tab') && !event.repeat) {
      event.preventDefault();
      interact();
    }
    if (key === 't' && !event.repeat) changeTime();
    if (key === ' ' && !event.repeat && event.target === document.body) {
      if (dialog.isOpen()) dialog.advance();
      else if (!recap.isOpen()) player.hop = 0.35;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) =>
    keys.delete(event.key.toLowerCase()),
  );
  window.addEventListener('blur', () => keys.clear());
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let down: { x: number; y: number } | null = null;
  renderer.domElement.addEventListener('pointerdown', (event) => {
    down = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener('pointerup', (event) => {
    if (
      !down ||
      Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10
    ) {
      down = null;
      return;
    }
    down = null;
    ndc.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1,
    );
    ray.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) target = hit;
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  const clock = new THREE.Clock(),
    look = new THREE.Vector3(),
    temp = new THREE.Vector3(),
    desired = new THREE.Vector3(),
    direction = new THREE.Vector3();
  camera.position.copy(player.group.position).add(offset);
  look.copy(player.group.position);
  function tick(): void {
    const dt = Math.min(clock.getDelta(), 0.05);
    const input = recap.isOpen() ? { x: 0, z: 0 } : keyDirection(keys);
    if (
      talking &&
      talking.group.position.distanceTo(player.group.position) > 2.8
    ) {
      dialog.close();
      talking = null;
    }
    direction.set(input.x, 0, input.z);
    if (!direction.lengthSq() && target) {
      direction.set(
        target.x - player.group.position.x,
        0,
        target.z - player.group.position.z,
      );
      if (direction.length() < 0.9) {
        direction.set(0, 0, 0);
        target = null;
      }
    }
    const moving = direction.lengthSq() > 0;
    if (moving) {
      direction.normalize();
      player.group.position.addScaledVector(direction, 4.6 * dt);
      Object.assign(
        player.group.position,
        resolve(player.group.position, 0.45, world.obstacles),
      );
      faceTowards(player, direction.x, direction.z, dt);
    }
    animateWalk(player, moving, dt);
    for (const v of residents) {
      const p = v.group.position,
        toPlayer = temp.copy(player.group.position).sub(p);
      if (toPlayer.length() < 2.2) {
        faceTowards(v, toPlayer.x, toPlayer.z, dt);
        animateWalk(v, false, dt);
      } else if (!v.target) {
        v.wait -= dt;
        if (v.wait <= 0) {
          const a = Math.random() * Math.PI * 2,
            r = 1 + Math.random() * 3.5;
          v.target = new THREE.Vector3(
            v.home[0] + Math.cos(a) * r,
            0,
            v.home[1] + Math.sin(a) * r,
          );
        }
        animateWalk(v, false, dt);
      } else {
        direction.copy(v.target).sub(p);
        direction.y = 0;
        if (direction.length() < 0.3) {
          v.target = null;
          v.wait = 1.5 + Math.random() * 3;
          animateWalk(v, false, dt);
        } else {
          direction.normalize();
          const before = p.clone();
          p.addScaledVector(direction, v.speed * dt);
          Object.assign(p, resolve(p, 0.45, world.obstacles));
          if (p.distanceTo(before) < v.speed * dt * 0.3) {
            v.target = null;
            v.wait = 1;
          }
          faceTowards(v, direction.x, direction.z, dt);
          animateWalk(v, true, dt, v.speed / 3);
        }
      }
    }
    if (!reduceMotion.matches) {
      const s = 1 + Math.sin(clock.elapsedTime * 1.2) * 0.012;
      world.foam.scale.set(s, 1, s);
      if (world.lighthouseBeam.visible)
        world.lighthouseBeam.rotation.y += dt * 0.9;
    }
    const k = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(desired.copy(player.group.position).add(offset), k);
    look.lerp(desired.copy(player.group.position).setY(1), k);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    sun.position.set(
      player.group.position.x - 10,
      20,
      player.group.position.z + 8,
    );
    sun.target.position.copy(player.group.position);
    sun.target.updateMatrixWorld();
    for (const v of residents) {
      const unread = (rumors[v.name] ?? []).some(
        (event) => !progress.readRumors.includes(rumorKey(v.name, event.id)),
      );
      v.label.textContent = residentLabel(
        v.name,
        unread,
        dialog.isOpen() && talking === v,
      );
      labels.update(v.label, temp.copy(v.group.position).setY(2.55));
    }
    const nearby = residents.find(
      (v) => v.group.position.distanceTo(player.group.position) < 2.2,
    );
    const nearBug = bugs.some(
      (bug) =>
        bug.mesh.visible &&
        bug.mesh.position.distanceTo(player.group.position) < 2,
    );
    prompt.hidden = recap.isOpen() || dialog.isOpen() || (!nearby && !nearBug);
    prompt.textContent = nearby
      ? `${nearby.name}와 이야기하기 · E / 탭`
      : '벌레 잡기 · E / 탭';
    for (const p of places) {
      const near =
        Math.hypot(
          p.pos.x - player.group.position.x,
          p.pos.z - player.group.position.z,
        ) < 4.5;
      p.label.hidden = !near;
      if (near) labels.update(p.label, p.pos);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
void start();
