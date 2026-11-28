import type { Island } from '../shared/events';
import type { Construction } from './construction/construction';
import type { Ledger } from './bridges/bridges';
import { bridgeRumors, pairKey } from './bridges/bridges';
import type { Progress } from './save';
import { knownRumors } from './rumors';

export type MapPosition = { x: number; y: number };

export function islandSummary(
  island: Island,
  construction: Construction,
  ledger: Ledger,
  progress: Progress,
  now: number,
) {
  const events = [
    ...island.events,
    ...construction.buildRumors,
    ...bridgeRumors(ledger, island.name),
  ];
  const names = ['모모', '단추', '느루'];
  const rumors = knownRumors(events, names, new Date(now).toISOString());
  const unread = new Set<string>();
  for (const name of names)
    for (const event of rumors[name] ?? []) {
      if (!progress.readRumors.includes(`${island.name}:${name}:${event.id}`))
        unread.add(event.id);
    }
  const last = Math.max(
    ...island.events
      .map((event) => Date.parse(event.at))
      .filter((time) => Number.isFinite(time) && time <= now),
    -Infinity,
  );
  const day = (time: number) => {
    const d = new Date(time);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  const days = Number.isFinite(last) ? day(now) - day(last) : null;
  const commits = island.events.filter(({ at }) => {
    const time = Date.parse(at);
    return time >= now - 30 * 86400000 && time <= now;
  }).length;
  return {
    name: island.name,
    commits,
    streak: island.streak,
    lastCommitLabel:
      days === null
        ? '커밋 없음'
        : days === 0
          ? '오늘'
          : days === 1
            ? '어제'
            : `${days}일 전`,
    landmarksDone: Object.values(construction.landmarks).filter(
      (state) => state.kind === 'complete',
    ).length,
    unreadRumors: unread.size,
    size: Math.min(1.4, 0.8 + (Math.log1p(commits) / Math.log(101)) * 0.6),
  };
}

export function seaLayout(count: number): MapPosition[] {
  const total = Math.max(0, Math.floor(count));
  if (total === 1) return [{ x: 0, y: 0 }];
  const inner = total >= 7 ? 1 : 0;
  const ring = total - inner;
  // 섬 지름(최대 약 3)과 아래 이름표 자리를 고려한 최소 간격.
  const gap = 4.4;
  const radius = Math.max(gap, gap / (2 * Math.sin(Math.PI / ring)));
  return Array.from({ length: total }, (_, index) => {
    if (inner && index === 0) return { x: 0, y: 0 };
    const angle = (2 * Math.PI * (index - inner)) / ring - Math.PI / 2;
    return {
      x: Math.cos(angle) * radius * 1.2,
      y: Math.sin(angle) * radius * 1.35,
    };
  });
}

export function moveMapSelection(
  index: number,
  key: string,
  positions: readonly MapPosition[],
): number {
  const origin = positions[index];
  const directions: Record<string, MapPosition> = {
    arrowup: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
  };
  const direction = directions[key.toLowerCase()];
  if (!origin || !direction) return index;
  let best = index;
  let score = Infinity;
  positions.forEach((position, candidate) => {
    const dx = position.x - origin.x,
      dy = position.y - origin.y;
    const forward = dx * direction.x + dy * direction.y;
    if (forward <= 0) return;
    const distance = Math.hypot(dx, dy);
    const value = (distance * distance) / forward;
    if (value < score) {
      score = value;
      best = candidate;
    }
  });
  return best;
}

export function mapBridges(
  names: readonly string[],
  ledger: Ledger,
): [number, number][] {
  const pairs: [number, number][] = [];
  for (let a = 0; a < names.length; a++)
    for (let b = a + 1; b < names.length; b++) {
      const left = names[a],
        right = names[b];
      if (
        left !== undefined &&
        right !== undefined &&
        (ledger.pairs[pairKey(left, right)]?.days.length ?? 0) >= 3
      )
        pairs.push([a, b]);
    }
  return pairs;
}
