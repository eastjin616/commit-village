import { describe, expect, it } from 'vitest';
import { sharedDays, updateLedger, stage, loadLedger, notice } from './bridges';

const island = (name: string, dates: string[]) => ({
  name,
  events: dates.map((at) => ({ at })),
});
describe('bridges', () => {
  it('compares local calendar dates and excludes days on one side', () => {
    const a = ['2026-01-01T23:30:00+09:00', '2026-01-03T12:00:00+09:00'];
    const b = ['2026-01-01T23:45:00+09:00'];
    const day = new Date(a[0]!).toLocaleDateString('en-CA');
    expect(sharedDays(a, b)).toEqual([day]);
  });
  it('accumulates unique days even when old events disappear', () => {
    const ledger = updateLedger({ version: 1, pairs: {} }, [
      island('A', ['2026-01-01T12:00:00Z']),
      island('B', ['2026-01-01T13:00:00Z']),
    ]);
    const next = updateLedger(ledger, [
      island('A', ['2026-02-01T12:00:00Z']),
      island('B', ['2026-02-01T12:00:00Z', '2026-02-01T13:00:00Z']),
    ]);
    expect(Object.values(next.pairs)[0]?.days).toHaveLength(2);
  });
  it('maps days to construction stages', () => {
    expect([0, 1, 2, 3, 9].map(stage)).toEqual([0, 1, 2, 3, 3]);
  });
  it('ignores corrupted storage and sanitizes the construction notice', () => {
    expect(loadLedger({ getItem: () => '{' })).toEqual({
      version: 1,
      pairs: {},
    });
    expect(notice('secret=abc', 2)).toContain(
      'secret=[가림]섬과 함께 커밋한 날 2/3',
    );
  });
});

it('creates a persistent completion rumor only once for both islands', async () => {
  const { completePairs, bridgeRumors } = await import('./bridges');
  const pair = JSON.stringify(['A', 'B']);
  const ledger = {
    version: 1 as const,
    pairs: {
      [pair]: {
        days: ['2026-01-01', '2026-01-02', '2026-01-03'],
        announced: false,
        completedAt: '2026-01-03T12:00:00Z',
      },
    },
  };
  expect(completePairs(ledger)).toHaveLength(1);
  expect(completePairs(ledger)).toHaveLength(0);
  expect(bridgeRumors(ledger, 'A')[0]?.build).toBe('B');
  expect(bridgeRumors(ledger, 'B')[0]?.build).toBe('A');
});

it('blocks reserved bridge sites while leaving old decorations intact', async () => {
  const { createConstruction, validPlacement } =
    await import('../construction/construction');
  const { bridgeObstacles } = await import('../../world/bridges');
  const state = createConstruction();
  state.decorations.push({ kind: 'fence', x: -3, z: -11, rotation: 0 });
  expect(validPlacement(state, { x: -3, z: -11 }, [], 0)).toBe(true);
  expect(validPlacement(state, { x: -3, z: -11 }, bridgeObstacles, 0)).toBe(
    false,
  );
  expect(state.decorations).toHaveLength(1);
});

it.each(['chatty', 'careful', 'lazy'] as const)(
  'gives %s a bridge voice',
  async (personality) => {
    const { dialogue } = await import('../dialogue');
    const event = {
      id: 'bridge',
      kind: 'bridge' as const,
      build: '솔바람',
      at: '2026-01-01T12:00:00Z',
      type: 'other' as const,
      tags: [],
      message: '',
      keyword: '',
      added: 0,
      deleted: 0,
      files: 0,
    };
    expect(dialogue(personality, event)).toContain(
      '솔바람섬과 다리가 이어졌대',
    );
  },
);

it('uses the local midnight boundary regardless of the timestamp offset', () => {
  const before = new Date(2026, 1, 3, 23, 59).toISOString();
  const after = new Date(2026, 1, 4, 0, 1).toISOString();
  const sameDay = new Date(2026, 1, 3, 0, 1).toISOString();
  expect(sharedDays([before, after], [sameDay])).toEqual(['2026-02-03']);
});

it('rejects malformed stored pairs and preserves valid storage', () => {
  const key = JSON.stringify(['A', 'B']);
  const valid = {
    version: 1,
    pairs: { [key]: { days: ['2026-02-03'], announced: false } },
  };
  expect(loadLedger({ getItem: () => JSON.stringify(valid) })).toEqual(valid);
  expect(
    loadLedger({
      getItem: () =>
        JSON.stringify({
          version: 1,
          pairs: { [key]: { days: ['oops'], announced: false } },
        }),
    }),
  ).toEqual({ version: 1, pairs: {} });
});

it('assigns pairs globally, symmetrically and deterministically with six islands', async () => {
  const { assignBridgeSlots, pairKey } = await import('./bridges');
  const names = ['A', 'B', 'C', 'D', 'E', 'F'];
  const pairs: Record<string, { days: string[]; announced: boolean }> = {};
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      if (a && b)
        pairs[pairKey(a, b)] = {
          days: Array(a === 'E' && b === 'F' ? 3 : 1).fill('2026-01-01'),
          announced: false,
        };
    }
  }
  const ledger = { version: 1 as const, pairs };
  const assigned = assignBridgeSlots(names, ledger);
  const shuffled = assignBridgeSlots([...names].reverse(), {
    version: 1,
    pairs: Object.fromEntries(Object.entries(pairs).reverse()),
  });
  expect(shuffled).toEqual(assigned);
  expect(assigned.E?.[0]?.name).toBe('F');
  expect(assigned.F?.[0]?.name).toBe('E');
  for (const name of names) {
    expect(assigned[name]?.length).toBeLessThanOrEqual(4);
    for (const neighbor of assigned[name] ?? [])
      expect(assigned[neighbor.name]?.map((entry) => entry.name)).toContain(
        name,
      );
  }
  expect(assigned.A?.map((item) => item.name)).toEqual(['B', 'C', 'D', 'E']);
  expect(assigned.A?.map((item) => item.name)).not.toContain('F');
  expect(assigned.F?.map((item) => item.name)).not.toContain('A');
});

it('formats safe bridge labels with progress only while building', async () => {
  const { bridgeLabel } = await import('./bridges');
  expect(bridgeLabel('솔바람', 2)).toBe('솔바람섬 다리 2/3');
  expect(bridgeLabel('솔바람', 3)).toBe('솔바람섬');
  expect(bridgeLabel('secret=abc', 1)).toBe('secret=[가림]섬 다리 1/3');
  expect(bridgeLabel('가'.repeat(40), 3)).toBe(`${'가'.repeat(30)}섬`);
});

it('fills all ten pairs for five islands and excludes unregistered islands', async () => {
  const { assignBridgeSlots, pairKey } = await import('./bridges');
  const names = ['A', 'B', 'C', 'D', 'E'];
  const ledger = {
    version: 1 as const,
    pairs: Object.fromEntries(
      names.flatMap((a, i) =>
        names
          .slice(i + 1)
          .map((b) => [
            pairKey(a, b),
            { days: ['2026-01-01'], announced: false },
          ]),
      ),
    ),
  };
  const all = assignBridgeSlots(names, ledger);
  expect(names.map((name) => all[name]?.length)).toEqual([4, 4, 4, 4, 4]);
  const remaining = assignBridgeSlots(names.slice(0, 4), ledger);
  expect(Object.keys(remaining)).not.toContain('E');
  for (const neighbors of Object.values(remaining))
    expect(neighbors.map((item) => item.name)).not.toContain('E');
});
