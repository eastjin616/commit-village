import { HUMAN_LABEL_HEIGHT } from './game/human-proportions';
import * as THREE from 'three';
import {
  gameKey,
  clampZoom,
  zoomFromDelta,
  zoomPercent,
  wheelZoomDelta,
} from './game/input';
import { createSound } from './audio';
import { createIsland } from './world/island';
import { U as bendUniforms } from './world/bend';
import { preloadModels } from './world/models';
import { createThumbnails } from './world/thumbnails';
import { createFestivalVisual } from './world/festival';
import { receiveFestivalConstruction } from './game/festival/batch';
import {
  loadFestival,
  saveFestival,
  receiveMerges,
  expireFestival,
  type ActiveFestival,
} from './game/festival/festival';
import { bridgeModel, bridgeSites, bridgeObstacles } from './world/bridges';
import {
  bridgeRumors,
  bridgeLabel,
  completePairs,
  loadLedger,
  notice,
  pairKey,
  saveLedger,
  assignBridgeSlots,
  updateLedger,
} from './game/bridges/bridges';
import { recentEvents } from './game/recap';
import { placementVisibility } from './ui/placement';
import {
  blendColor,
  blendNumber,
  nextMode,
  skyAt,
  themes,
  type TimeMode,
  type TimeOfDay,
} from './world/timeOfDay';
import { coordinatesForTimeZone, sunTimes } from './world/sun';
import { owlEvent } from './game/owl';
import {
  initialBedtime,
  updateBedtime,
  doorAnswerPoint,
  doorFacingTarget,
  updateDoorPhase,
  type DoorPhase,
  homeRoute,
  type BedtimeState,
} from './game/bedtime';
import { clearOwlPerch, owlPerch } from './world/owl';
import { createCharacters } from './game/characters';
import { defaultAvatar, validateAvatar, type Avatar } from './game/avatar';
import { openAvatarCreator } from './ui/avatar-creator';
import {
  CHARACTER_RADIUS,
  keyDirection,
  resolve,
  separateCharacters,
  selectWanderTarget,
} from './game/movement';
import { createLabels, homeLabel, residentLabel } from './ui/labels';
import { createHud } from './ui/hud';
import { emptyIslandHint, siteLabel } from './ui/island-hints';
import { loadEvents } from './game/events-loader';
import { knownRumors } from './game/rumors';
import {
  available,
  receiveEvents,
  startLandmark,
  placeDecoration,
  moveDecoration,
  removeDecoration,
  validPlacement,
  landmarkDefinitions,
  type Landmark,
  type Construction,
  type DecorationKind,
  type Rotation,
} from './game/construction/construction';
import { loadConstruction, saveConstruction } from './game/construction/save';
import { decorationModel, tintGhost } from './world/decorations';
import { createConstructionPanel } from './ui/construction';
import { browserStorage, loadSave, saveProgress } from './game/save';
import { createDialog } from './ui/dialog';
import { createRecap } from './ui/recap';
import { onboarding } from './ui/onboarding';
import { canSwitchIsland, createIslandPicker } from './ui/island-picker';
import { openSeaMap } from './ui/sea-map';
import { islandSummary, mapBridges } from './game/sea-map';

async function start(): Promise<void> {
  if (window.village && !location.hash) {
    const folder = await window.village.getOnboardingFolder();
    if (folder || !(await window.village.getRepos()).length)
      await onboarding(window.village, folder);
  }
  if (import.meta.env.VITE_WEB_DEMO === '1') {
    let dismissed = false;
    try {
      dismissed =
        localStorage.getItem('commit-village-demo-card-dismissed') === '1';
    } catch {
      /* optional storage */
    }
    if (!dismissed) {
      const card = document.createElement('div');
      card.id = 'demo-card';
      card.className = 'panel';
      const link = document.createElement('a');
      link.href = 'https://github.com/eastjin616/commit-village#설치';
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = '내 커밋으로 마을 만들기 → 설치 방법';
      const close = document.createElement('button');
      close.type = 'button';
      close.setAttribute('aria-label', '데모 안내 닫기');
      close.textContent = '×';
      close.onclick = () => {
        card.remove();
        try {
          localStorage.setItem('commit-village-demo-card-dismissed', '1');
        } catch {
          /* optional storage */
        }
      };
      card.append(link, close);
      document.body.append(card);
      // 조작 안내(#hint)가 좁은 창에서 여러 줄로 늘어나도 카드가 그 위로 떠 있게 한다.
      const hintObserver = new ResizeObserver(() => placeAboveHint());
      let observedHint: HTMLElement | null = null;
      function placeAboveHint() {
        const hint = document.getElementById('hint');
        if (hint && hint !== observedHint) {
          observedHint = hint;
          hintObserver.observe(hint);
        }
        const visible = hint && getComputedStyle(hint).display !== 'none';
        card.style.bottom = `${visible ? window.innerHeight - hint.getBoundingClientRect().top + 14 : 16}px`;
      }
      // HUD(#hint)는 데이터를 읽은 뒤 만들어지므로 생길 때까지 지켜본다.
      new MutationObserver(placeAboveHint).observe(document.body, {
        childList: true,
      });
      window.addEventListener('resize', placeAboveHint);
      placeAboveHint();
    }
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
  const now = new Date().toISOString();
  const debugHash =
    location.hash === '#sea-map' ||
    window.village ||
    import.meta.env.DEV ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
      ? location.hash
      : '';
  const emptyDemo = debugHash === '#empty-island';
  const zoomDemo = debugHash === '#zoom=1.6';
  const pickerDemo = debugHash === '#picker-demo';
  const seaMapDemo = debugHash === '#sea-map';
  const bridgeDemo = debugHash === '#bridge-demo';
  const festivalDemo = debugHash === '#festival-demo';
  const skyDemo = /^#sky=(?:[01]\d|2[0-3]):[0-5]\d$/.test(debugHash);
  const owlDemo = debugHash === '#owl-demo';
  const knockDemo = debugHash === '#knock-demo';
  let knockDemoStarted = false;
  const homesDemo =
    knockDemo ||
    debugHash === '#night-homes' ||
    debugHash === '#night-homes=walk';
  const demo =
    emptyDemo ||
    seaMapDemo ||
    zoomDemo ||
    skyDemo ||
    owlDemo ||
    homesDemo ||
    debugHash === '#night' ||
    bridgeDemo ||
    pickerDemo ||
    festivalDemo ||
    debugHash === '#avatar-creator' ||
    debugHash === '#humans' ||
    debugHash === '#build-demo' ||
    debugHash === '#build-place=bench';
  const avatarStorageKey = 'commit-village-avatar';
  let savedAvatar: string | null = null;
  if (!debugHash) {
    try {
      savedAvatar = localStorage.getItem(avatarStorageKey);
    } catch {
      /* Storage may be unavailable. */
    }
  }
  let playerAvatar: Avatar = { ...defaultAvatar };
  if (savedAvatar) {
    try {
      playerAvatar = validateAvatar(JSON.parse(savedAvatar));
    } catch {
      /* Use defaults for corrupt data. */
    }
  }
  function saveAvatar(avatar: Avatar) {
    if (!debugHash) {
      try {
        localStorage.setItem(avatarStorageKey, JSON.stringify(avatar));
      } catch {
        /* Storage may be unavailable. */
      }
    }
  }
  if (!debugHash && !savedAvatar) {
    playerAvatar =
      (await openAvatarCreator(playerAvatar, false)) ?? playerAvatar;
    saveAvatar(playerAvatar);
  }
  const demoNames = ['솔바람', '별빛', '구름']
    .filter((name) => name !== island.name)
    .slice(0, 2);
  if (bridgeDemo) {
    allIslands = [
      island,
      ...demoNames.map((name) => ({ ...island, name, events: [] })),
    ];
  }
  if (pickerDemo) {
    allIslands = [
      '솔바람',
      '별빛',
      '구름',
      '아주 길고 아름다운 이름을 가진 작은 섬마을과 반짝이는 바다 건너 숲속의 이야기',
    ].map((name) => ({ ...island, name, events: [] }));
    island = allIslands[0] ?? island;
  }
  if (seaMapDemo) {
    const names = ['솔바람', '별빛', '구름', '파도', '숲길', '노을'];
    allIslands = names.map((name, index) => ({
      ...island,
      name,
      streak: index,
      events: Array.from(
        { length: [0, 3, 8, 16, 30, 60][index] ?? 0 },
        (_, i) => ({
          id: `sea-demo-${index}-${i}`,
          at: new Date(Date.now() - (i % 25) * 86400000).toISOString(),
          type: 'feat' as const,
          tags: [],
          message: '',
          keyword: '',
          added: 0,
          deleted: 0,
          files: 0,
        }),
      ),
    }));
    island = allIslands[0] ?? island;
  }
  if (emptyDemo) {
    island = { ...island, events: [], idleDays: 63 };
    allIslands = [island];
  }
  const sound = createSound(
    debugHash === '#night' || homesDemo ? 'night' : 'day',
    !homesDemo,
  );
  const storage = demo ? undefined : browserStorage();
  const progress = loadSave(storage);
  let ledger = loadLedger(storage);
  function updateBridges(at = new Date().toISOString()) {
    ledger = updateLedger(ledger, allIslands, at);
    if (bridgeDemo) {
      ledger.pairs[pairKey(island.name, demoNames[0] ?? '솔바람')] = {
        days: ['2026-01-01', '2026-01-02', '2026-01-03'],
        announced: true,
        completedAt: now,
      };
      ledger.pairs[pairKey(island.name, demoNames[1] ?? '별빛')] = {
        days: ['2026-01-01', '2026-01-02'],
        announced: false,
      };
    }
    if (seaMapDemo) {
      ledger.pairs = {};
      for (const [a, b] of [
        [0, 1],
        [2, 3],
      ]) {
        const left = allIslands[a ?? -1],
          right = allIslands[b ?? -1];
        if (left && right)
          ledger.pairs[pairKey(left.name, right.name)] = {
            days: ['2026-01-01', '2026-01-02', '2026-01-03'],
            announced: true,
            completedAt: now,
          };
      }
    }
    if (completePairs(ledger).length) sound.play('bridge');
    saveLedger(storage, ledger);
  }
  updateBridges(now);
  const neighbors = (name: string) =>
    assignBridgeSlots(
      allIslands.map((item) => item.name),
      ledger,
    )[name] ?? [];
  let construction: Construction = loadConstruction(storage, island.name, []);
  function receive(state: Construction, events: typeof island.events) {
    const batch = receiveFestivalConstruction(state, events);
    if (batch.completed.length) sound.play('landmark');
    for (const id of batch.completed)
      state.buildRumors.push({
        id: `build:${id}`,
        kind: 'build',
        build: landmarkDefinitions[id].name,
        at: new Date().toISOString(),
        type: 'other',
        tags: [],
        message: `${landmarkDefinitions[id].name} 완성`,
        keyword: '',
        added: 0,
        deleted: 0,
        files: 0,
      });
    return batch.plazaComplete;
  }
  let festivalLedger = loadFestival(storage, island.name, island.events);
  const startupRecent = recentEvents(island.events, progress.lastVisitAt, now);
  const recentIds = new Set(startupRecent.map((event) => event.id));
  receiveMerges(
    festivalLedger,
    island.events.filter((event) => !recentIds.has(event.id)),
    false,
    Date.parse(now),
    null,
  );
  saveFestival(storage, island.name, festivalLedger);
  let festival: ActiveFestival | null = null;
  let missingPlaza = false;
  let pendingMerges = startupRecent;
  const startupPlazaComplete = receive(construction, island.events);
  const firstWebDemoVisit =
    import.meta.env.VITE_WEB_DEMO === '1' &&
    !savedAvatar &&
    island.name === allIslands[0]?.name;
  if (firstWebDemoVisit) construction.landmarks.plaza = { kind: 'complete' };
  if (demo && !zoomDemo && !bridgeDemo && !pickerDemo && !emptyDemo) {
    if (debugHash === '#build-place=bench')
      receiveEvents(
        construction,
        Array.from({ length: 3 }, (_, i) => ({
          id: `placement-demo-${i}`,
          at: now,
          type: 'feat',
          tags: [],
          message: '',
          keyword: '',
          added: 0,
          deleted: 0,
          files: 0,
        })),
      );
    construction.landmarks.workshop = { kind: 'complete' };
    construction.landmarks.library = { kind: 'building', remaining: 1 };
    construction.landmarks.lighthouse = { kind: 'complete' };
    construction.landmarks.plaza = { kind: 'complete' };
    construction.decorations = [
      { kind: 'flower', x: 2, z: 2, rotation: 0 },
      { kind: 'bench', x: 3, z: 2, rotation: 1 },
      { kind: 'lamp', x: 4, z: 2, rotation: 0 },
    ];
  }
  const persistConstruction = () => {
    if (!demo) saveConstruction(storage, island.name, construction);
  };
  persistConstruction();
  const previousVisit = progress.lastVisitAt;
  const initialMap = (!location.hash && allIslands.length >= 2) || seaMapDemo;
  let recap = createRecap(
    {
      ...island,
      events: [...island.events, ...bridgeRumors(ledger, island.name)],
    },
    progress.lastVisitAt,
    now,
    [
      '#play',
      '#empty-island',
      ...(zoomDemo ? [debugHash] : []),
      '#talk=momo',
      '#night',
      ...(homesDemo ? [debugHash] : []),
      '#owl-demo',
      ...(skyDemo ? [debugHash] : []),
      '#build',
      '#build-decor',
      '#build-demo',
      '#build-place=bench',
      '#bridge-demo',
      '#festival-demo',
      '#picker-demo',
      '#avatar-creator',
      '#humans',
    ].includes(debugHash),
  );
  if (initialMap) recap.hide();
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
  let zoom = zoomDemo ? 1.6 : 1;
  try {
    const saved = storage?.getItem('commit-village-zoom');
    zoom = zoomDemo
      ? 1.6
      : saved === null || saved === undefined
        ? 1
        : clampZoom(Number(saved));
  } catch {
    /* optional storage */
  }
  let currentZoom = zoom;
  const zoomButton = document.createElement('button');
  zoomButton.className = 'zoom-indicator';
  zoomButton.type = 'button';
  zoomButton.title = '누르면 원래 크기 (0)';
  const zoomIcon = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'svg',
  );
  zoomIcon.setAttribute('viewBox', '0 0 24 24');
  zoomIcon.setAttribute('aria-hidden', 'true');
  const zoomPath = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'path',
  );
  zoomPath.setAttribute(
    'd',
    'M21 21l-4.4-4.4M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z',
  );
  zoomIcon.append(zoomPath);
  const zoomText = document.createElement('span');
  zoomButton.append(zoomIcon, zoomText);
  document.body.append(zoomButton);
  let zoomTimer: number | undefined;
  function showZoom() {
    zoomText.textContent = `${zoomPercent(zoom)}%`;
    zoomButton.classList.remove('idle', 'at-default');
    window.clearTimeout(zoomTimer);
    zoomTimer = window.setTimeout(() => {
      zoomButton.classList.add('idle');
      zoomButton.classList.toggle('at-default', zoom === 1);
    }, 1500);
  }
  function setZoom(value: number) {
    if (zoomDemo) return;
    const nextZoom = clampZoom(value);
    if (nextZoom === zoom) return;
    zoom = nextZoom;
    showZoom();
    try {
      storage?.setItem('commit-village-zoom', String(zoom));
    } catch {
      /* optional storage */
    }
  }
  zoomButton.addEventListener('click', () => {
    setZoom(1);
    document.body.focus({ preventScroll: true });
  });
  if (zoom !== 1 || zoomDemo) showZoom();
  else zoomButton.classList.add('idle', 'at-default');
  window.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      setZoom(
        zoomFromDelta(
          zoom,
          wheelZoomDelta(
            event.deltaY *
              (event.deltaMode === 1
                ? 16
                : event.deltaMode === 2
                  ? window.innerHeight
                  : 1),
            event.ctrlKey,
          ),
        ),
      );
    },
    { passive: false },
  );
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
  const modelsReady = preloadModels().then(() => {
    world.homes.forEach((home) => home.syncWindow());
  });
  const festivalVisual = createFestivalVisual(
    scene,
    () => reduceMotion.matches,
  );
  const { human, applyAvatar, owl, animateWalk, faceTowards } =
    createCharacters(scene, world.mesh, world.B, () => reduceMotion.matches);
  const player = human(playerAvatar);
  player.group.position.set(emptyDemo ? -3.6 : 0, 0, emptyDemo ? 3.4 : 2);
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
  const residentAvatars: Avatar[] = [
    {
      ...defaultAvatar,
      hair: 'pigtails',
      outfitColor: 'pink',
      hairColor: 'brown',
    },
    {
      ...defaultAvatar,
      hair: 'bob',
      outfitColor: 'blue',
      accessory: 'glasses',
      top: 'vest',
    },
    {
      ...defaultAvatar,
      face: 'sleepy',
      outfitColor: 'green',
      accessory: 'beanie',
      hairColor: 'chestnut',
    },
  ];
  const residents = villagers.map((data, index) => {
    const c = human(residentAvatars[index] ?? defaultAvatar);
    c.group.position.set(
      debugHash === '#humans' ? (index - 1) * 1.4 : data.home[0],
      0,
      debugHash === '#humans' ? 0 : data.home[1],
    );
    return {
      ...c,
      ...data,
      label: labels.create(data.name),
      target: null as THREE.Vector3 | null,
      wait: 1 + Math.random() * 2,
      bedtime: 'out' as BedtimeState,
      glow: 0,
      route: [] as { x: number; z: number }[],
      routeGoal: '',
      routeRetry: 0,
    };
  });
  const owlModel = owl();
  owlModel.group.position.set(owlPerch.x, 0.44, owlPerch.z);
  owlModel.group.visible = false;
  const owlLabel = labels.create('부엉');
  owlLabel.hidden = true;
  let owlKeyword = '';
  const places = world.places.map((place) => ({
    ...place,
    label: labels.create(place.text, true),
  }));
  const bridgeGroup = new THREE.Group();
  scene.add(bridgeGroup);
  let bridgeLabels: {
    label: HTMLDivElement;
    pos: THREE.Vector3;
    name: string;
    days: number;
  }[] = [];
  function refreshBridges() {
    bridgeLabels.forEach((entry) => entry.label.remove());
    bridgeGroup.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    bridgeGroup.clear();
    bridgeLabels = neighbors(island.name).flatMap((entry, index) => {
      const site = bridgeSites[index];
      if (!site) return [];
      const model = bridgeModel(entry.days);
      model.position.set(site.x, 0, site.z);
      model.rotation.y = site.angle;
      model.userData.bridgeName = entry.name;
      bridgeGroup.add(model);
      return [
        {
          ...entry,
          label: labels.create(bridgeLabel(entry.name, entry.days), true),
          pos: new THREE.Vector3(site.x, 1.8, site.z),
        },
      ];
    });
  }
  refreshBridges();
  let time: TimeOfDay = 'day';
  const savedMode = storage?.getItem('commit-village-time-mode');
  let mode: TimeMode =
    debugHash === '#night' || owlDemo || homesDemo
      ? 'night'
      : debugHash === '#humans'
        ? 'day'
        : skyDemo
          ? 'auto'
          : savedMode === 'day' ||
              savedMode === 'sunset' ||
              savedMode === 'night'
            ? savedMode
            : 'auto';
  const hud = createHud(() => changeTime(), island.name, loaded.sample);
  hud.setEmptyHint(emptyIslandHint(island));
  const siteLabels = (
    ['workshop', 'library', 'lighthouse', 'plaza'] as const
  ).map((id: Landmark) => ({ id, label: labels.create('', true) }));
  const emptyCard = document.createElement('section');
  emptyCard.id = 'empty-island-card';
  emptyCard.className = 'panel';
  emptyCard.hidden = true;
  emptyCard.innerHTML =
    '<strong>커밋하면 마을이 자라요</strong><p>feat는 공방, fix는 벌레 잡기처럼 커밋 종류마다 마을에 일이 생겨요.</p>';
  const closeEmptyCard = document.createElement('button');
  closeEmptyCard.type = 'button';
  closeEmptyCard.className = 'btn';
  closeEmptyCard.textContent = '닫기';
  emptyCard.append(closeEmptyCard);
  document.body.append(emptyCard);
  let hintSeen = false;
  try {
    hintSeen =
      !emptyDemo &&
      localStorage.getItem('commit-village-empty-hint-seen') === '1';
  } catch {
    /* 저장소를 사용할 수 없어도 안내한다. */
  }
  function dismissEmptyCard() {
    emptyCard.hidden = true;
    hintSeen = true;
    if (!emptyDemo) {
      try {
        localStorage.setItem('commit-village-empty-hint-seen', '1');
      } catch {
        /* 저장 실패는 게임을 막지 않는다. */
      }
    }
  }
  closeEmptyCard.addEventListener('click', dismissEmptyCard);
  const bonus = () =>
    progress.caughtBugs.filter((id) => id.startsWith(`${island.name}:`)).length;
  const updateResources = () => {
    const totals = available(construction, bonus());
    hud.setResources(totals.wood, totals.stone, totals.books);
  };
  updateResources();
  let rumors = knownRumors(
    [
      ...island.events,
      ...construction.buildRumors,
      ...bridgeRumors(ledger, island.name),
    ],
    villagers.map((v) => v.name),
    new Date().toISOString(),
  );
  let talking: (typeof residents)[number] | null = null;
  let talkingOwl = false;
  let talkingAtDoor = false;
  let bedtimeNight: boolean | null = null;
  let bedtimeChanged = performance.now();
  let bedtimeFestival = false;
  let doorSequence: {
    resident: (typeof residents)[number];
    phase: DoorPhase;
    startedAt: number;
    front: THREE.Vector3;
    opened: boolean;
  } | null = null;
  const sleepLabel = labels.create('zZ');
  sleepLabel.hidden = true;
  const doorLight = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 1.3),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  doorLight.visible = false;
  scene.add(doorLight);
  function startDoor(resident: (typeof residents)[number]) {
    const home = world.homes[residents.indexOf(resident)];
    if (!home || doorSequence) return;
    talking = resident;
    talkingAtDoor = true;
    resident.bedtime = 'answeringDoor';
    resident.group.position.copy(home.door);
    doorLight.position.copy(home.door).add(new THREE.Vector3(0, 0.7, 0.05));
    const front = doorAnswerPoint(home.door, player.group.position);
    doorSequence = {
      resident,
      phase: 'opening',
      startedAt: performance.now(),
      front: new THREE.Vector3(front.x, 0, front.z),
      opened: false,
    };
    sound.play('knock');
  }
  function openResidentDialog(
    resident: (typeof residents)[number],
    sleepy: boolean,
  ) {
    dialog.open(
      resident.name,
      resident.personality,
      rumors[resident.name] ?? [],
      island.idleDays ?? 0,
      festival ? 'festival' : missingPlaza ? 'missing-plaza' : null,
      sleepy,
    );
    missingPlaza = false;
  }
  const dialog = createDialog(
    island.name,
    (id) => {
      if (!talking) return;
      const key = rumorKey(talking.name, id);
      if (!progress.readRumors.includes(key)) progress.readRumors.push(key);
      saveProgress(progress, storage);
    },
    (voice, length) => sound.dialogue(voice, length),
  );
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
  function showToast(message: string) {
    toast.textContent = message;
    toast.hidden = false;
    window.setTimeout(() => {
      toast.hidden = true;
    }, 2500);
  }
  function onFestivalStart() {
    sound.festivalStart();
    showToast('머지 축제가 열렸어!');
  }
  function onFestivalEnd() {
    sound.festivalEnd();
    festivalVisual.hide();
  }
  function processFestival(
    events: typeof island.events,
    plazaComplete: boolean,
  ) {
    const result = receiveMerges(
      festivalLedger,
      events,
      plazaComplete,
      Date.now(),
      festival,
    );
    saveFestival(storage, island.name, festivalLedger);
    if (result.kind === 'missing-plaza') missingPlaza = true;
    if (result.kind === 'started' || result.kind === 'extended') {
      festival = result.active;
      missingPlaza = false;
      festivalVisual.show(festival.keyword);
      if (result.kind === 'started') onFestivalStart();
    }
  }
  if (festivalDemo || firstWebDemoVisit) {
    const merge = island.events.find((event) => event.tags.includes('merge'));
    festival = {
      endsAt: Date.now() + 60000,
      keyword: merge?.keyword ?? '축제',
    };
    residents.forEach((resident, index) => {
      const angle = (index * Math.PI * 2) / residents.length;
      resident.group.position.set(
        6 + Math.cos(angle) * 3,
        0,
        5 + Math.sin(angle) * 3,
      );
    });
    festivalVisual.show(festival.keyword);
    onFestivalStart();
    pendingMerges = [];
  }
  let placement: {
    kind: DecorationKind;
    rotation: Rotation;
    moving: number | null;
  } | null = null;
  let ghost: THREE.Group | null = null;
  let point = { x: 0, z: 0 };
  const models = new THREE.Group();
  scene.add(models);
  const guide = document.createElement('div');
  guide.className = 'panel build-guide';
  guide.textContent = '위치 선택 · 클릭 / 탭 놓기 · R 회전 · Esc 취소';
  guide.hidden = true;
  document.body.append(guide);
  const menu = document.createElement('div');
  menu.className = 'panel decoration-menu';
  menu.hidden = true;
  document.body.append(menu);
  function refreshConstruction() {
    world.setLandmarks(construction.landmarks);
    models.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    models.clear();
    construction.decorations.forEach((item, index) => {
      const model = decorationModel(item.kind);
      model.position.set(item.x, 0, item.z);
      model.rotation.y = (item.rotation * Math.PI) / 2;
      model.userData.decorationIndex = index;
      models.add(model);
    });
    updateResources();
    world.lighthouseBeam.visible =
      time === 'night' && construction.landmarks.lighthouse.kind === 'complete';
  }
  function updatePlacementVisibility() {
    const visibility = placementVisibility(placement !== null);
    hud.setHintHidden(visibility.hintHidden);
    guide.hidden = visibility.guideHidden;
  }
  function cancelPlacement() {
    placement = null;
    if (ghost) scene.remove(ghost);
    ghost = null;
    updatePlacementVisibility();
  }
  function beginPlacement(kind: DecorationKind, moving: number | null = null) {
    cancelPlacement();
    menu.hidden = true;
    dialog.close();
    talking = null;
    target = null;
    placement = {
      kind,
      moving,
      rotation:
        moving === null ? 0 : (construction.decorations[moving]?.rotation ?? 0),
    };
    ghost = decorationModel(kind, true);
    scene.add(ghost);
    updatePlacementVisibility();
    updateGhost();
  }
  function movementObstacles() {
    return [
      ...world.obstacles,
      ...bridgeObstacles,
      ...construction.decorations
        .filter((item) => item.kind !== 'path')
        .map((item) => ({ x: item.x, z: item.z, r: 0.5 })),
    ];
  }
  function updateGhost() {
    if (!placement || !ghost) return;
    ghost.position.set(point.x, 0.05, point.z);
    ghost.rotation.y = (placement.rotation * Math.PI) / 2;
    tintGhost(
      ghost,
      validPlacement(
        construction,
        point,
        [...world.obstacles, ...bridgeObstacles],
        placement.moving ?? -1,
      ),
    );
  }
  const panel = createConstructionPanel(
    () => construction,
    bonus,
    (id) => {
      if (startLandmark(construction, id, bonus())) {
        persistConstruction();
        refreshConstruction();
      }
    },
    (id) => beginPlacement(id),
    (open) => sound.play(open ? 'open' : 'close'),
    () => modelsReady.then(() => createThumbnails(world.landmarkModel)),
  );
  const buildButton = document.createElement('button');
  buildButton.className = 'btn build-button';
  buildButton.textContent = '건설 · B';
  buildButton.onclick = () => {
    cancelPlacement();
    menu.hidden = true;
    panel.open();
  };
  document.body.append(buildButton);
  const wardrobeButton = document.createElement('button');
  wardrobeButton.className = 'btn wardrobe-button';
  wardrobeButton.textContent = '옷장 · C';
  let creatorOpen = false;
  async function showWardrobe() {
    if (
      creatorOpen ||
      panel.isOpen() ||
      placement ||
      dialog.isOpen() ||
      recap.isOpen() ||
      document.getElementById('onboarding')
    )
      return;
    creatorOpen = true;
    keys.clear();
    target = null;
    const result = await openAvatarCreator(playerAvatar, true);
    if (result) {
      playerAvatar = result;
      applyAvatar(player, result);
      saveAvatar(result);
    }
    creatorOpen = false;
  }
  wardrobeButton.onclick = () => {
    void showWardrobe();
  };
  document.body.append(wardrobeButton);
  const mapButton = document.createElement('button');
  mapButton.type = 'button';
  mapButton.className = 'btn map-button';
  mapButton.textContent = '지도 · G';
  document.body.append(mapButton);
  const soundButton = document.createElement('button');
  soundButton.type = 'button';
  soundButton.className = 'btn sound-button';
  const updateSoundButton = () => {
    soundButton.textContent = sound.muted() ? '소리 꺼짐 · M' : '소리 켜짐 · M';
    soundButton.setAttribute('aria-pressed', String(!sound.muted()));
  };
  const toggleSound = () => {
    sound.toggle();
    updateSoundButton();
  };
  soundButton.onclick = toggleSound;
  document.getElementById('hud')?.append(soundButton);
  updateSoundButton();
  if (clearOwlPerch(construction, [...world.obstacles, ...bridgeObstacles]))
    persistConstruction();
  refreshConstruction();
  if (debugHash === '#build' || debugHash === '#build-demo') panel.open();
  if (debugHash === '#build-decor') panel.open('decorations');
  function applyIsland(next: typeof island) {
    const changed = island.name !== next.name;
    if (changed) {
      if (festival) onFestivalEnd();
      festival = null;
      missingPlaza = false;
      pendingMerges = [];
      festivalLedger = loadFestival(storage, next.name, next.events);
    }
    island = next;
    hud.setIsland(island.name);
    hud.setEmptyHint(emptyIslandHint(island));
    dialog.setIsland(island.name);
    construction = loadConstruction(storage, island.name, []);
    clearOwlPerch(construction, [...world.obstacles, ...bridgeObstacles]);
    const pendingIds = new Set(pendingMerges.map((event) => event.id));
    const plazaComplete = receive(construction, island.events);
    processFestival(
      island.events.filter((event) => !pendingIds.has(event.id)),
      plazaComplete,
    );
    persistConstruction();
    refreshConstruction();
    updateResources();
    rumors = knownRumors(
      [
        ...island.events,
        ...construction.buildRumors,
        ...bridgeRumors(ledger, island.name),
      ],
      villagers.map((v) => v.name),
      new Date().toISOString(),
    );
    updateBugs();
    refreshBridges();
    dialog.close();
    talking = null;
  }
  const islandSwitchAllowed = () =>
    canSwitchIsland({
      placement: placement !== null,
      construction: panel.isOpen(),
      dialog: dialog.isOpen(),
      recap: recap.isOpen(),
      onboarding:
        document.getElementById('onboarding') !== null ||
        creatorOpen ||
        mapOpen,
    });
  let mapOpen = false;
  const picker = createIslandPicker(
    (next) => switchIsland(next),
    () => keys.clear(),
    islandSwitchAllowed,
  );
  document.getElementById('hud')?.append(picker.element);
  function switchIsland(next: typeof island) {
    if (!demo) localStorage.setItem('cv-selected-island', next.name);
    applyIsland(next);
    applyTime();
    refreshSelect();
  }
  function refreshSelect() {
    picker.update(allIslands, island.name);
    hud.setIslandShortcutVisible(allIslands.length >= 2);
    mapButton.hidden = allIslands.length < 2;
  }
  refreshSelect();
  picker.setDisabled(!islandSwitchAllowed());
  document.body.tabIndex = -1;
  document.body.focus({ preventScroll: true });
  window.village?.onEventsUpdated((data) => {
    if (bridgeDemo || pickerDemo || seaMapDemo) return;
    allIslands = data.islands;
    updateBridges();
    const next = allIslands.find((item) => item.name === island.name);
    if (next) applyIsland(next);
    else if (allIslands[0]) applyIsland(allIslands[0]);
    applyTime();
    refreshSelect();
    if (!festival) {
      showToast('방금 커밋이 들어왔어!');
      sound.play('resource');
    }
  });
  function useBridge(name: string) {
    const entry = bridgeLabels.find((item) => item.name === name);
    if (!entry) return;
    if (entry.days < 3) {
      toast.textContent = notice(name, entry.days);
      toast.hidden = false;
      window.setTimeout(() => {
        toast.hidden = true;
      }, 2500);
      return;
    }
    const next = allIslands.find((item) => item.name === name);
    if (!next) return;
    const previous = island.name;
    switchIsland(next);
    const index = neighbors(next.name).findIndex(
      (item) => item.name === previous,
    );
    const site = index < 0 ? undefined : bridgeSites[index];
    if (site) {
      const arrival = resolve(
        { x: site.x * 0.85, z: site.z * 0.85 },
        0.45,
        movementObstacles(),
      );
      player.group.position.set(arrival.x, 0, arrival.z);
      target = null;
    }
  }
  function interact() {
    if (recap.isOpen() || placement || (doorSequence && !dialog.isOpen()))
      return;
    if (dialog.isOpen()) {
      dialog.advance();
      return;
    }
    const nearBridge = bridgeLabels.find(
      (entry) => entry.pos.distanceTo(player.group.position) < 3,
    );
    if (nearBridge) {
      useBridge(nearBridge.name);
      return;
    }
    if (
      owlModel.group.visible &&
      owlModel.group.position.distanceTo(player.group.position) < 2.2
    ) {
      talking = null;
      talkingOwl = true;
      dialog.openOwl(owlKeyword);
      return;
    }
    const nearResident = residents.find((v, index) => {
      const home = world.homes[index];
      return v.bedtime === 'inside'
        ? !!home && home.door.distanceTo(player.group.position) < 2.2
        : v.group.visible &&
            v.group.position.distanceTo(player.group.position) < 2.2;
    });
    if (nearResident) {
      if (nearResident.bedtime === 'inside') startDoor(nearResident);
      else {
        talking = nearResident;
        talkingAtDoor = false;
        openResidentDialog(nearResident, false);
      }
      return;
    }
    const bug = bugs.find(
      (b) =>
        b.mesh.visible && b.mesh.position.distanceTo(player.group.position) < 2,
    );
    if (bug) {
      sound.play('bug');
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
  type VisualTheme = {
    sky: string;
    fog: string;
    sea: string;
    hemiSky: string;
    hemiGround: string;
    hemiI: number;
    lantern: number;
    sun: string;
    sunI: number;
  };
  let currentTheme: VisualTheme = { ...themes.day };
  let targetTheme: VisualTheme = currentTheme;
  let transitionFrom: VisualTheme = currentTheme;
  let transitionStarted = performance.now();
  const colorKeys = [
    'sky',
    'fog',
    'sea',
    'hemiSky',
    'hemiGround',
    'sun',
  ] as const;
  const numberKeys = ['hemiI', 'sunI', 'lantern'] as const;
  function mixTheme(
    a: VisualTheme,
    b: VisualTheme,
    ratio: number,
  ): VisualTheme {
    const result = { ...a };
    for (const key of colorKeys)
      result[key] = blendColor(a[key], b[key], ratio);
    for (const key of numberKeys)
      result[key] = blendNumber(a[key], b[key], ratio);
    return result;
  }
  function renderTheme(t: VisualTheme) {
    scene.background = new THREE.Color(t.sky);
    scene.fog = new THREE.Fog(t.fog, 40, 90);
    world.waterMat.color.set(t.sea);
    hemi.color.set(t.hemiSky);
    hemi.groundColor.set(t.hemiGround);
    hemi.intensity = t.hemiI;
    sun.color.set(t.sun);
    sun.intensity = t.sunI;
  }
  function applyTime(): void {
    const now = new Date();
    const effective = new Date(now);
    if (skyDemo) {
      const [hour, minute] = debugHash.slice(5).split(':').map(Number);
      effective.setHours(hour ?? 0, minute ?? 0, 0, 0);
    }
    const coords = coordinatesForTimeZone(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      -now.getTimezoneOffset(),
    );
    const solar = sunTimes(effective, coords.latitude, coords.longitude);
    let phase: TimeOfDay = mode === 'auto' ? 'day' : mode;
    let dark = mode === 'night';
    let target: VisualTheme = themes[phase];
    if (mode === 'auto' && solar) {
      const sky = skyAt(effective, solar.sunrise, solar.sunset);
      phase = sky.phase;
      dark = sky.night;
      target = mixTheme(
        themes[sky.blend.from],
        themes[sky.blend.to],
        sky.blend.ratio,
      );
    } else if (mode === 'auto' && !solar) {
      const start = Date.UTC(effective.getFullYear(), 0, 1);
      const day =
        (Date.UTC(
          effective.getFullYear(),
          effective.getMonth(),
          effective.getDate(),
        ) -
          start) /
        86400000;
      const summer =
        coords.latitude * Math.sin(((day - 80) * 2 * Math.PI) / 365.2422) >= 0;
      phase = summer ? 'day' : 'night';
      dark = !summer;
      target = themes[phase];
    }
    time = dark ? 'night' : phase === 'night' ? 'dawn' : phase;
    if (bedtimeNight === null) {
      residents.forEach((v, index) => {
        v.bedtime =
          homesDemo && debugHash.endsWith('=walk')
            ? 'out'
            : initialBedtime(dark && !festival);
        const home = world.homes[index];
        if (v.bedtime === 'inside' && home) v.group.position.copy(home.door);
      });
      bedtimeChanged =
        performance.now() - (debugHash === '#night-homes=walk' ? 30000 : 0);
    } else if (dark !== bedtimeNight) bedtimeChanged = performance.now();
    bedtimeNight = dark;
    if (knockDemo && !knockDemoStarted && residents[0]?.bedtime === 'inside') {
      const home = world.homes[0];
      if (home) {
        player.group.position.copy(home.door).add(new THREE.Vector3(1.5, 0, 2));
        knockDemoStarted = true;
        startDoor(residents[0]);
      }
    }
    transitionFrom = currentTheme;
    targetTheme = target;
    transitionStarted = performance.now();
    world.lighthouseBeam.visible =
      dark && construction.landmarks.lighthouse.kind === 'complete';
    world.lighthouseLamp.color.set(dark ? '#FFF1A8' : '#FFE38A');
    hud.setTime(phase, mode, effective, dark);
    sound.setTime(dark ? 'night' : phase === 'dawn' ? 'sunset' : phase);
    const event = owlEvent(island.events, now, dark || phase === 'dawn');
    owlModel.group.visible = owlDemo || !!event;
    owlLabel.hidden = !owlModel.group.visible;
    owlKeyword = event?.keyword ?? '새벽 커밋';
  }
  function changeTime(): void {
    if (debugHash === '#night' || skyDemo || owlDemo || homesDemo) return;
    mode = nextMode(mode);
    try {
      if (!demo) storage?.setItem('commit-village-time-mode', mode);
    } catch {
      /* optional storage */
    }
    applyTime();
  }
  applyTime();
  window.setInterval(applyTime, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) applyTime();
  });
  const zoomObstacles = Array.from(
    document.querySelectorAll(
      '#hint, #dialog, .build-guide, .decoration-menu, #prompt, #toast',
    ),
  );
  function positionZoomButton() {
    zoomButton.style.bottom = '16px';
    let buttonRect = zoomButton.getBoundingClientRect();
    for (const obstacle of zoomObstacles) {
      const rect = obstacle.getBoundingClientRect();
      if (
        rect.width &&
        rect.height &&
        buttonRect.left < rect.right &&
        buttonRect.right > rect.left &&
        buttonRect.top < rect.bottom &&
        buttonRect.bottom > rect.top
      ) {
        zoomButton.style.bottom = `${window.innerHeight - rect.top + 8}px`;
        buttonRect = zoomButton.getBoundingClientRect();
      }
    }
  }
  const zoomLayoutObserver = new ResizeObserver(positionZoomButton);
  const zoomVisibilityObserver = new MutationObserver(positionZoomButton);
  for (const obstacle of zoomObstacles) {
    zoomLayoutObserver.observe(obstacle);
    zoomVisibilityObserver.observe(obstacle, {
      attributes: true,
      attributeFilter: ['hidden', 'style', 'class'],
    });
  }
  window.addEventListener('resize', positionZoomButton);
  positionZoomButton();
  const keys = new Set<string>();
  window.addEventListener('focusin', (event) => {
    if (picker.contains(event.target)) keys.clear();
  });
  if (pickerDemo) picker.open();
  let target: THREE.Vector3 | null = null;
  function showMap(forced = false) {
    if (mapOpen || allIslands.length < 2 || (!forced && !islandSwitchAllowed()))
      return;
    mapOpen = true;
    keys.clear();
    target = null;
    const visible = allIslands;
    const current = Math.max(
      0,
      visible.findIndex((item) => item.name === island.name),
    );
    const summaries = visible.map((item, index) => {
      const state =
        item.name === island.name
          ? construction
          : loadConstruction(storage, item.name, []);
      const summary = islandSummary(item, state, ledger, progress, Date.now());
      return seaMapDemo ? { ...summary, landmarksDone: index % 5 } : summary;
    });
    openSeaMap({
      islands: summaries,
      bridges: mapBridges(
        visible.map((item) => item.name),
        ledger,
      ),
      current,
      sea: targetTheme.sea,
      forced,
      onChoose(index) {
        const next = visible[index];
        if (next && next.name !== island.name) switchIsland(next);
        if (forced && !seaMapDemo) {
          recap.remove();
          recap = createRecap(
            {
              ...island,
              events: [...island.events, ...bridgeRumors(ledger, island.name)],
            },
            previousVisit,
            now,
            false,
          );
        }
      },
      onClose() {
        mapOpen = false;
        document.body.focus({ preventScroll: true });
      },
    });
  }
  mapButton.onclick = () => showMap();
  if (initialMap) showMap(!seaMapDemo);
  if (debugHash === '#avatar-creator') void showWardrobe();
  if (debugHash === '#build-place=bench') {
    point = { x: 1, z: 3 };
    beginPlacement('bench');
  }
  window.addEventListener('keydown', (event) => {
    if (
      mapOpen ||
      creatorOpen ||
      picker.isOpen() ||
      picker.contains(event.target)
    )
      return;
    if (
      event.target instanceof HTMLElement &&
      (event.target.matches('input, textarea, select') ||
        event.target.isContentEditable)
    )
      return;
    const key = gameKey(event);
    if (
      !emptyCard.hidden &&
      (event.key === 'Escape' ||
        [
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
        ].includes(key ?? ''))
    )
      dismissEmptyCard();
    if (!key) return;
    if (key === 'g' && !event.repeat) {
      showMap();
      return;
    }
    if (['zoomIn', 'zoomOut', 'zoomReset'].includes(key)) {
      event.preventDefault();
      if (!event.repeat)
        setZoom(
          key === 'zoomReset'
            ? 1
            : zoomFromDelta(zoom, key === 'zoomIn' ? -120 : 120),
        );
      return;
    }
    if (
      /^[1-9]$/.test(key) &&
      allIslands.length >= 2 &&
      islandSwitchAllowed() &&
      !event.repeat &&
      event.target === document.body
    ) {
      const next = allIslands[Number(key) - 1];
      if (next) switchIsland(next);
      return;
    }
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
    if (key === 'm' && !event.repeat) {
      toggleSound();
      return;
    }
    if (key === 'c' && !event.repeat) {
      void showWardrobe();
      return;
    }
    if (key === 'b' && !event.repeat) {
      if (panel.isOpen()) panel.close();
      else {
        cancelPlacement();
        panel.open();
      }
      return;
    }
    if (key === 'escape') {
      cancelPlacement();
      panel.close();
      menu.hidden = true;
      return;
    }
    if (key === 'r' && placement && !event.repeat) {
      placement.rotation = ((placement.rotation + 1) % 4) as Rotation;
      updateGhost();
      return;
    }
    if ((key === 'e' || key === 'tab') && !event.repeat) {
      event.preventDefault();
      interact();
    }
    if (key === 't' && !event.repeat) changeTime();
    if (key === 'h' && !event.repeat) hud.toggleHint();
    if (
      key === 'enter' &&
      !event.repeat &&
      dialog.isOpen() &&
      event.target === document.body
    ) {
      event.preventDefault();
      dialog.advance();
      return;
    }
    if (key === 'space' && !event.repeat && event.target === document.body) {
      if (dialog.isOpen()) dialog.advance();
      else if (!recap.isOpen()) {
        player.hop = 0.35;
        sound.play('jump');
      }
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) =>
    keys.delete(gameKey(event) ?? ''),
  );
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('click', (event) => {
    if (
      event.detail > 0 &&
      event.target instanceof Element &&
      event.target.closest('button') &&
      !picker.isOpen() &&
      !creatorOpen
    ) {
      document.body.focus({ preventScroll: true });
    }
  });
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let down: { x: number; y: number } | null = null;
  function pointerPoint(event: PointerEvent) {
    ndc.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1,
    );
    ray.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) {
      point = { x: Math.round(hit.x), z: Math.round(hit.z) };
      updateGhost();
    }
  }
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (placement) pointerPoint(event);
  });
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
    pointerPoint(event);
    if (placement) {
      const success =
        placement.moving === null
          ? placeDecoration(
              construction,
              placement.kind,
              point,
              placement.rotation,
              [...world.obstacles, ...bridgeObstacles],
              bonus(),
            )
          : moveDecoration(
              construction,
              placement.moving,
              point,
              placement.rotation,
              [...world.obstacles, ...bridgeObstacles],
            );
      if (success) {
        sound.play('place');
        persistConstruction();
        refreshConstruction();
        cancelPlacement();
      } else sound.play('invalid');
      return;
    }
    if (panel.isOpen()) return;
    const bridgeHit = ray.intersectObjects(bridgeGroup.children, true)[0]
      ?.object;
    if (bridgeHit) {
      let node: THREE.Object3D | null = bridgeHit;
      while (node && node.parent !== bridgeGroup) node = node.parent;
      const name: unknown = node?.userData.bridgeName;
      if (typeof name === 'string') {
        useBridge(name);
        return;
      }
    }
    const selected = ray.intersectObjects(models.children, true)[0]?.object;
    if (selected) {
      let node: THREE.Object3D | null = selected;
      while (node && node.parent !== models) node = node.parent;
      const index: unknown = node?.userData.decorationIndex;
      if (typeof index === 'number') {
        const item = construction.decorations[index];
        if (item) {
          menu.replaceChildren();
          for (const [label, action] of [
            ['옮기기', () => beginPlacement(item.kind, index)],
            [
              '회수',
              () => {
                sound.play('remove');
                removeDecoration(construction, index);
                persistConstruction();
                refreshConstruction();
                menu.hidden = true;
              },
            ],
          ] as const) {
            const button = document.createElement('button');
            button.className = 'btn';
            button.textContent = label;
            button.onclick = action;
            menu.append(button);
          }
          menu.hidden = false;
          return;
        }
      }
    }
    menu.hidden = true;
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
  camera.position.copy(player.group.position).addScaledVector(offset, zoom);
  look.copy(player.group.position);
  let nextStep = 0;
  function tick(): void {
    picker.setDisabled(!islandSwitchAllowed());
    const dt = Math.min(clock.getDelta(), 0.05);
    if (pendingMerges.length && !recap.isOpen()) {
      processFestival(pendingMerges, startupPlazaComplete);
      pendingMerges = [];
    }
    if (festival && !expireFestival(festival, Date.now())) {
      festival = null;
      onFestivalEnd();
    }
    currentTheme = mixTheme(
      transitionFrom,
      targetTheme,
      Math.min(
        1,
        (performance.now() - transitionStarted) /
          (reduceMotion.matches ? 1 : 1500),
      ),
    );
    renderTheme(currentTheme);
    world.setLantern(currentTheme.lantern);
    if (owlModel.group.visible) {
      owlModel.head.rotation.z = reduceMotion.matches
        ? 0
        : Math.sin(clock.elapsedTime * 0.7) * 0.1;
      labels.update(owlLabel, temp.copy(owlModel.group.position).setY(1.95));
    }
    festivalVisual.update(clock.elapsedTime, time === 'night');
    const input =
      mapOpen || creatorOpen || recap.isOpen() || panel.isOpen() || placement
        ? { x: 0, z: 0 }
        : keyDirection(keys);
    if (
      talking &&
      (talkingAtDoor
        ? (doorSequence?.front.distanceTo(player.group.position) ?? Infinity)
        : talking.group.position.distanceTo(player.group.position)) > 2.8
    ) {
      dialog.close();
      if (!doorSequence) talking = null;
    }
    if (
      talkingOwl &&
      (!dialog.isOpen() ||
        !owlModel.group.visible ||
        owlModel.group.position.distanceTo(player.group.position) > 2.8)
    ) {
      if (dialog.isOpen()) dialog.close();
      talkingOwl = false;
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
    const obstacles = movementObstacles();
    const moving = direction.lengthSq() > 0;
    if (moving) {
      if (clock.elapsedTime >= nextStep) {
        sound.play('step');
        nextStep = clock.elapsedTime + 0.38;
      }
      direction.normalize();
      player.group.position.addScaledVector(direction, 4.6 * dt);
      Object.assign(
        player.group.position,
        resolve(player.group.position, CHARACTER_RADIUS, obstacles),
      );
      faceTowards(player, direction.x, direction.z, dt);
    }
    animateWalk(player, moving, dt);
    if (bedtimeFestival !== !!festival) {
      bedtimeFestival = !!festival;
      bedtimeChanged = performance.now();
    }
    for (const [index, v] of residents.entries()) {
      const home = world.homes[index];
      if (!home) continue;
      if (
        v.bedtime === 'answeringDoor' ||
        festival ||
        talking !== v ||
        !dialog.isOpen()
      ) {
        const previous = v.bedtime;
        v.bedtime = updateBedtime(
          v.bedtime,
          v.personality,
          bedtimeNight ?? false,
          !!festival,
          (performance.now() - bedtimeChanged) / 1000,
        );
        if (previous !== v.bedtime) v.routeGoal = '';
        if (previous === 'inside' && v.bedtime === 'comingOut')
          v.group.position.copy(home.door);
      }
      home.setSmoke(
        v.bedtime === 'inside',
        clock.elapsedTime,
        reduceMotion.matches,
      );
      if (doorSequence?.resident === v) {
        const sequence = doorSequence;
        if (v.bedtime !== 'answeringDoor') {
          doorLight.visible = false;
          sleepLabel.hidden = true;
          v.body.scale.set(1, 1, 1);
          v.head.rotation.x = 0;
          v.eyes.forEach((eye) => {
            eye.scale.y = 1;
          });
          doorSequence = null;
          talkingAtDoor = false;
        } else {
          let elapsed = (performance.now() - sequence.startedAt) / 1000;
          const tooFar = sequence.front.distanceTo(player.group.position) > 2.8;
          const closed = (sequence.opened && !dialog.isOpen()) || tooFar;
          if (tooFar && !sequence.opened) {
            sequence.phase = 'talking';
            sequence.opened = true;
          }
          const next = updateDoorPhase(
            sequence.phase,
            elapsed,
            closed,
            reduceMotion.matches,
          );
          if (next !== sequence.phase) {
            sequence.phase = next;
            sequence.startedAt = performance.now();
            elapsed = 0;
            if (next === 'yawning') v.group.position.copy(sequence.front);
          }
          const front = sequence.front;
          doorLight.visible =
            sequence.phase === 'opening' && !reduceMotion.matches;
          v.group.visible = sequence.phase !== 'opening';
          v.label.hidden = !v.group.visible;
          v.glow = Math.min(1, v.glow + dt * 2);
          home.setGlow(v.glow);
          if (sequence.phase === 'walkingOut')
            v.group.position.lerpVectors(
              home.door,
              front,
              Math.min(1, elapsed / 0.8),
            );
          if (sequence.phase === 'walkingHome')
            v.group.position.lerpVectors(
              front,
              home.door,
              Math.min(1, elapsed / 0.8),
            );
          if (sequence.phase === 'talking' && !sequence.opened) {
            v.group.position.copy(front);
            sequence.opened = true;
            openResidentDialog(v, true);
          }
          animateWalk(
            v,
            sequence.phase === 'walkingOut' || sequence.phase === 'walkingHome',
            dt,
          );
          const facing = doorFacingTarget(sequence.phase);
          const facingPoint =
            facing === 'front'
              ? front
              : facing === 'door'
                ? home.door
                : player.group.position;
          const dx = facingPoint.x - v.group.position.x;
          const dz = facingPoint.z - v.group.position.z;
          if (dx * dx + dz * dz > 0.000001)
            faceTowards(
              v,
              dx,
              dz,
              sequence.phase === 'yawning' || sequence.phase === 'talking'
                ? 1
                : dt,
            );
          sleepLabel.hidden = sequence.phase !== 'yawning';
          if (sequence.phase === 'yawning') {
            const wave = Math.sin(Math.PI * Math.min(1, elapsed));
            v.body.scale.y = 1 + wave * 0.18;
            v.head.rotation.x = -wave * 0.2;
            v.eyes.forEach((eye) => {
              eye.scale.y = 0.12;
            });
            sleepLabel.style.opacity = String(1 - elapsed);
            labels.update(
              sleepLabel,
              v.group.position.clone().setY(HUMAN_LABEL_HEIGHT + elapsed * 0.5),
            );
          } else v.head.rotation.x = 0;
          if (sequence.phase === 'farewell' && v.hop <= 0) v.hop = 0.35;
          if (sequence.phase === 'done') {
            v.bedtime = 'inside';
            v.group.visible = false;
            sleepLabel.hidden = true;
            doorSequence = null;
            talking = null;
            talkingAtDoor = false;
          }
          continue;
        }
      }
      v.group.visible = v.bedtime !== 'inside';
      v.label.hidden = !v.group.visible;
      v.glow = v.bedtime === 'inside' ? Math.min(1, v.glow + dt * 2) : 0;
      home.setGlow(v.glow);
      if (v.bedtime === 'inside') continue;
      if (debugHash === '#humans') {
        animateWalk(v, false, dt);
        labels.update(
          v.label,
          v.group.position.clone().setY(HUMAN_LABEL_HEIGHT),
        );
        continue;
      }
      const walkTo = (destination: THREE.Vector3): boolean => {
        if (v.group.position.distanceTo(destination) < 0.3) {
          v.routeGoal = '';
          return true;
        }
        const goal = `${destination.x},${destination.z}`;
        v.routeRetry -= dt;
        if (v.routeGoal !== goal || (!v.route.length && v.routeRetry <= 0)) {
          v.route = homeRoute(v.group.position, destination, obstacles);
          v.routeGoal = goal;
          v.routeRetry = 1;
        }
        while (
          v.route.length &&
          Math.hypot(
            v.route[0]!.x - v.group.position.x,
            v.route[0]!.z - v.group.position.z,
          ) < 0.18
        )
          v.route.shift();
        const waypoint = v.route[0];
        if (!waypoint) {
          animateWalk(v, false, dt);
          return false;
        }
        direction.set(
          waypoint.x - v.group.position.x,
          0,
          waypoint.z - v.group.position.z,
        );
        const distance = direction.length();
        direction.normalize();
        const before = v.group.position.clone();
        v.group.position.addScaledVector(
          direction,
          Math.min(v.speed * dt, distance),
        );
        Object.assign(
          v.group.position,
          resolve(v.group.position, CHARACTER_RADIUS, obstacles),
        );
        if (
          v.group.position.distanceTo(before) < v.speed * dt * 0.15 &&
          v.routeRetry <= 0
        ) {
          v.routeGoal = '';
          v.routeRetry = 1;
        }
        faceTowards(v, direction.x, direction.z, dt);
        animateWalk(v, true, dt, v.speed / 3);
        return false;
      };
      if (v.bedtime === 'goingHome' || v.bedtime === 'comingOut') {
        const destination = home.door.clone();
        if (v.bedtime === 'comingOut') destination.z += 1.2;
        if (walkTo(destination)) {
          v.bedtime = v.bedtime === 'goingHome' ? 'inside' : 'out';
          v.target = null;
          v.wait = 1;
          animateWalk(v, false, dt);
        }
        continue;
      }
      if (festival) {
        const angle = (index * Math.PI * 2) / residents.length;
        const destination = new THREE.Vector3(
          6 + Math.cos(angle) * 3,
          0,
          5 + Math.sin(angle) * 3,
        );
        Object.assign(
          destination,
          resolve(destination, CHARACTER_RADIUS, obstacles),
        );
        if (walkTo(destination)) {
          if (v.hop <= 0) v.hop = 0.35;
          animateWalk(v, false, dt);
        }
        v.target = null;
        continue;
      }
      const p = v.group.position,
        toPlayer = temp.copy(player.group.position).sub(p);
      if (toPlayer.length() < 2.2) {
        faceTowards(v, toPlayer.x, toPlayer.z, dt);
        animateWalk(v, false, dt);
      } else if (!v.target) {
        v.wait -= dt;
        if (v.wait <= 0) {
          const candidate = selectWanderTarget(
            () => {
              const a = Math.random() * Math.PI * 2;
              const r = 1 + Math.random() * 3.5;
              return {
                x: v.home[0] + Math.cos(a) * r,
                z: v.home[1] + Math.sin(a) * r,
              };
            },
            obstacles,
            residents
              .filter((other) => other !== v && other.group.visible)
              .flatMap((other) =>
                other.target
                  ? [other.group.position, other.target]
                  : [other.group.position],
              ),
          );
          if (candidate)
            v.target = new THREE.Vector3(candidate.x, 0, candidate.z);
          else v.wait = 1;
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
          Object.assign(p, resolve(p, CHARACTER_RADIUS, obstacles));
          if (p.distanceTo(before) < v.speed * dt * 0.3) {
            v.target = null;
            v.wait = 1;
          }
          faceTowards(v, direction.x, direction.z, dt);
          animateWalk(v, true, dt, v.speed / 3);
        }
      }
    }
    const separationResidents = residents.filter(
      (v) => v.group.visible && v.bedtime !== 'answeringDoor',
    );
    const separated = separateCharacters(
      player.group.position,
      separationResidents.map((v) => v.group.position),
      obstacles,
    );
    Object.assign(player.group.position, separated.player);
    separationResidents.forEach((v, index) =>
      Object.assign(v.group.position, separated.residents[index]),
    );
    if (!reduceMotion.matches) {
      const s = 1 + Math.sin(clock.elapsedTime * 1.2) * 0.012;
      world.foam.scale.set(s, 1, s);
      if (world.lighthouseBeam.visible)
        world.lighthouseBeam.rotation.y += dt * 0.9;
    }
    const k = 1 - Math.exp(-dt * 4.5);
    currentZoom += (zoom - currentZoom) * k;
    const cameraDistanceChange = offset.length() * (currentZoom - 1);
    bendUniforms.focus.value = 20 + cameraDistanceChange;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = 40 + cameraDistanceChange;
      scene.fog.far = 90 + cameraDistanceChange;
    }
    camera.position.lerp(
      desired.copy(player.group.position).addScaledVector(offset, currentZoom),
      k,
    );
    look.lerp(desired.copy(player.group.position).setY(0.65), k);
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
      if (v.group.visible)
        labels.update(
          v.label,
          temp.copy(v.group.position).setY(HUMAN_LABEL_HEIGHT),
        );
    }
    const nearby = residents.find((v, index) => {
      const home = world.homes[index];
      return v.bedtime === 'inside'
        ? !!home && home.door.distanceTo(player.group.position) < 2.2
        : v.group.visible &&
            v.group.position.distanceTo(player.group.position) < 2.2;
    });
    const nearBug = bugs.some(
      (bug) =>
        bug.mesh.visible &&
        bug.mesh.position.distanceTo(player.group.position) < 2,
    );
    const nearBridge = bridgeLabels.find(
      (entry) => entry.pos.distanceTo(player.group.position) < 3,
    );
    const nearOwl =
      owlModel.group.visible &&
      owlModel.group.position.distanceTo(player.group.position) < 2.2;
    prompt.hidden =
      !!placement ||
      recap.isOpen() ||
      dialog.isOpen() ||
      (!nearby && !nearBug && !nearBridge && !nearOwl);
    prompt.textContent = nearBridge
      ? '다리 살펴보기 · E / 탭'
      : nearOwl
        ? '부엉과 이야기하기 · E / 탭'
        : nearby
          ? nearby.bedtime === 'inside'
            ? `${nearby.name}네 집 문 두드리기 · E / 탭`
            : `${nearby.name}와 이야기하기 · E / 탭`
          : '벌레 잡기 · E / 탭';
    emptyCard.hidden =
      hintSeen ||
      !emptyIslandHint(island) ||
      dialog.isOpen() ||
      recap.isOpen() ||
      document.getElementById('onboarding') !== null;
    for (const site of siteLabels) {
      const pos = world.landmarkPosition(site.id);
      const text = siteLabel(construction, site.id, bonus());
      const near =
        Math.hypot(
          pos.x - player.group.position.x,
          pos.z - player.group.position.z,
        ) < 3;
      site.label.hidden = !near || text === null;
      if (near && text !== null) {
        site.label.textContent = text;
        labels.update(site.label, temp.copy(pos).setY(2.5));
      }
    }
    for (const entry of bridgeLabels) labels.update(entry.label, entry.pos);
    for (const p of places) {
      const resident = residents.find((v) => p.text === `${v.name}네 집`);
      const unread =
        resident &&
        resident.bedtime === 'inside' &&
        (rumors[resident.name] ?? []).some(
          (event) =>
            !progress.readRumors.includes(rumorKey(resident.name, event.id)),
        );
      const inside = resident?.bedtime === 'inside';
      p.label.textContent = inside ? homeLabel(p.text, !!unread) : p.text;
      p.label.classList.toggle('place', !inside);
      const near =
        Math.hypot(
          p.pos.x - player.group.position.x,
          p.pos.z - player.group.position.z,
        ) < 4.5;
      p.label.hidden = !inside && !near;
      if (inside || near) labels.update(p.label, p.pos, inside);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
void start();
