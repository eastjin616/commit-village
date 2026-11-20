import { describe, expect, it } from 'vitest';
import type { VillageEvent } from '../../shared/events';
import {
  createConstruction,
  receiveEvents,
  available,
  unlockReason,
  startLandmark,
  placeDecoration,
  moveDecoration,
  removeDecoration,
} from './construction';

const event = (
  id: string,
  type: VillageEvent['type'] = 'feat',
): VillageEvent => ({
  id,
  type,
  at: '2026-11-21T00:00:00Z',
  tags: [],
  message: '',
  keyword: '',
  added: 0,
  deleted: 0,
  files: 0,
});

describe('construction', () => {
  it('keeps received resources across sync windows and ignores duplicate ids', () => {
    const state = createConstruction();
    receiveEvents(state, [event('a'), event('b', 'fix'), event('a')]);
    receiveEvents(state, [event('b', 'fix')]);
    expect(available(state, 2)).toEqual({ wood: 1, stone: 3, books: 0 });
  });
  it('shows missing commits and requires the cost before starting', () => {
    const state = createConstruction();
    receiveEvents(state, [event('a', 'test')]);
    expect(unlockReason(state, 'lighthouse')).toBe('test 커밋 2개 더 필요');
    receiveEvents(state, [event('b', 'test'), event('c', 'test')]);
    expect(startLandmark(state, 'lighthouse', 0)).toBe(false);
  });
  it('advances only for new commits after construction starts', () => {
    const state = createConstruction();
    receiveEvents(
      state,
      Array.from({ length: 10 }, (_, i) => event(`w${i}`)),
    );
    receiveEvents(
      state,
      Array.from({ length: 3 }, (_, i) => event(`s${i}`, 'fix')),
    );
    expect(startLandmark(state, 'workshop', 0)).toBe(true);
    receiveEvents(state, [event('new')]);
    receiveEvents(state, [event('new')]);
    expect(state.landmarks.workshop).toEqual({
      kind: 'building',
      remaining: 1,
    });
    receiveEvents(state, [event('new2')]);
    expect(state.landmarks.workshop).toEqual({ kind: 'complete' });
  });
  it('validates grid and collisions, moves and refunds decorations', () => {
    const state = createConstruction();
    receiveEvents(state, [event('a'), event('b')]);
    const obstacles = [{ x: 1, z: 1, r: 0.5 }];
    expect(
      placeDecoration(state, 'flower', { x: 20, z: 0 }, 0, obstacles, 0),
    ).toBe(false);
    expect(
      placeDecoration(state, 'flower', { x: 1, z: 1 }, 0, obstacles, 0),
    ).toBe(false);
    expect(
      placeDecoration(state, 'flower', { x: 0, z: 0 }, 1, obstacles, 0),
    ).toBe(true);
    expect(
      placeDecoration(state, 'flower', { x: 0, z: 0 }, 0, obstacles, 0),
    ).toBe(false);
    expect(moveDecoration(state, 0, { x: 2, z: 0 }, 3, obstacles)).toBe(true);
    expect(state.decorations[0]).toMatchObject({ x: 2, z: 0, rotation: 3 });
    expect(removeDecoration(state, 0)).toBe(true);
    expect(available(state, 0).wood).toBe(2);
  });
});

it('migrates old storage from current events and restores each island independently', async () => {
  const { loadConstruction, saveConstruction } = await import('./save');
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const first = loadConstruction(storage, 'one', [event('old')]);
  expect(available(first, 0).wood).toBe(1);
  saveConstruction(storage, 'one', first);
  expect(available(loadConstruction(storage, 'one', []), 0).wood).toBe(1);
  expect(available(loadConstruction(storage, 'two', []), 0).wood).toBe(0);
});

it.each(['chatty', 'careful', 'lazy'] as const)(
  'uses a build voice for %s',
  async (personality) => {
    const { dialogue } = await import('../dialogue');
    expect(
      dialogue(personality, {
        ...event('built'),
        kind: 'build',
        build: '도서관',
      }),
    ).toContain('도서관');
  },
);

it('restores an unfinished landmark and progresses it only for unseen commits', async () => {
  const { loadConstruction, saveConstruction } = await import('./save');
  let saved = '';
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, value: string) => {
      saved = value;
    },
  };
  const state = createConstruction();
  receiveEvents(state, [
    ...Array.from({ length: 10 }, (_, i) => event(`wood${i}`)),
    ...Array.from({ length: 3 }, (_, i) => event(`stone${i}`, 'fix')),
  ]);
  startLandmark(state, 'workshop', 0);
  receiveEvents(state, [event('first')]);
  saveConstruction(storage, 'island', state);
  const restored = loadConstruction(storage, 'island', [event('first')]);
  expect(restored.landmarks.workshop).toEqual({
    kind: 'building',
    remaining: 1,
  });
  expect(receiveEvents(restored, [event('second')])).toEqual(['workshop']);
  expect(receiveEvents(restored, [event('second')])).toEqual([]);
});

it('persists completion rumors and each personality reacts differently', async () => {
  const { loadConstruction, saveConstruction } = await import('./save');
  const { dialogue } = await import('../dialogue');
  let saved = '';
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, value: string) => {
      saved = value;
    },
  };
  const state = createConstruction();
  state.buildRumors.push({
    ...event('build:library'),
    kind: 'build',
    build: '도서관',
  });
  saveConstruction(storage, 'island', state);
  const restored = loadConstruction(storage, 'island', []);
  const rumor = restored.buildRumors[0];
  expect(rumor).toBeDefined();
  if (!rumor) throw new Error('missing rumor');
  expect(
    new Set(
      ['chatty', 'careful', 'lazy'].map((voice) =>
        dialogue(voice as 'chatty' | 'careful' | 'lazy', rumor),
      ),
    ).size,
  ).toBe(3);
});

it('initializes the ledger from current events when only legacy progress exists', async () => {
  const { loadConstruction, saveConstruction } = await import('./save');
  const data = new Map([
    [
      'commit-village-progress',
      JSON.stringify({ readRumors: [], caughtBugs: [], bonusStone: 0 }),
    ],
  ]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const current = [event('legacy-fix', 'fix'), event('legacy-doc', 'docs')];
  const state = loadConstruction(storage, 'old-island', current);
  saveConstruction(storage, 'old-island', state);
  expect(
    available(loadConstruction(storage, 'old-island', [current[0]!]), 0),
  ).toEqual({ wood: 0, stone: 1, books: 1 });
});

it('preserves a moved decoration on reload and refunds its full cost on recovery', async () => {
  const { loadConstruction, saveConstruction } = await import('./save');
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const state = createConstruction();
  receiveEvents(state, [event('wood-1'), event('wood-2')]);
  expect(placeDecoration(state, 'fence', { x: 0, z: 0 }, 0, [], 0)).toBe(true);
  expect(moveDecoration(state, 0, { x: 3, z: 1 }, 2, [])).toBe(true);
  saveConstruction(storage, 'island', state);
  const restored = loadConstruction(storage, 'island', []);
  expect(restored.decorations).toEqual([
    { kind: 'fence', x: 3, z: 1, rotation: 2 },
  ]);
  expect(available(restored, 0).wood).toBe(0);
  expect(removeDecoration(restored, 0)).toBe(true);
  expect(available(restored, 0).wood).toBe(2);
  saveConstruction(storage, 'island', restored);
  expect(loadConstruction(storage, 'island', []).decorations).toEqual([]);
});
