import { describe, expect, it } from 'vitest';
import { dialogue, idleDialogue } from './dialogue';
import { knownRumors } from './rumors';
import { resources } from './resources';
import { parseEvents, sampleEvents } from './events-loader';
import { loadSave, saveProgress } from './save';
import type { VillageEvent } from '../shared/events';

const event: VillageEvent = {
  id: '1',
  at: '2026-11-20T12:00:00Z',
  type: 'fix',
  tags: [],
  message: 'fix: bug',
  keyword: '',
  added: 2,
  deleted: 1,
  files: 1,
};
describe('village systems', () => {
  it('creates deterministic personality and type dialogue without empty quotes', () => {
    for (const personality of ['chatty', 'careful', 'lazy'] as const) {
      const result = dialogue(personality, event);
      expect(result).toBe(dialogue(personality, event));
      expect(result).not.toMatch(/''|“”|‘’/);
      expect(result.length).toBeGreaterThan(5);
    }
    expect(dialogue('chatty', { ...event, type: 'docs' })).not.toBe(
      dialogue('chatty', event),
    );
  });
  it('spreads from momo one recipient per informed villager per day', () => {
    const villagers = ['모모', '단추', '느루'];
    expect(knownRumors([event], villagers, '2026-11-20')['단추']).toHaveLength(
      0,
    );
    expect(knownRumors([event], villagers, '2026-11-21')['단추']).toHaveLength(
      1,
    );
    expect(knownRumors([event], villagers, '2026-11-22')['느루']).toHaveLength(
      1,
    );
  });
  it('converts events to resources', () => {
    expect(
      resources([
        event,
        { ...event, type: 'docs' },
        { ...event, type: 'feat' },
      ]),
    ).toEqual({ wood: 1, stone: 1, books: 1 });
  });
  it('falls back on invalid data', () => {
    expect(parseEvents('{')).toEqual({ data: sampleEvents, sample: true });
    expect(parseEvents('{}').sample).toBe(true);
    expect(parseEvents(JSON.stringify(sampleEvents)).sample).toBe(false);
  });
  it('survives unavailable or throwing storage', () => {
    expect(loadSave(undefined).readRumors).toEqual([]);
    const storage = {
      getItem: () => {
        throw Error();
      },
      setItem: () => {
        throw Error();
      },
    };
    expect(loadSave(storage).caughtBugs).toEqual([]);
    expect(() => saveProgress(loadSave(storage), storage)).not.toThrow();
  });
});

describe('dialogue coverage', () => {
  const subjects = {
    feat: '새로운 것이 생겼대',
    fix: '벌레를 고쳤대',
    docs: '책에 새로운 이야기를 적었대',
    test: '등대가 더 밝아졌대',
    refactor: '마을을 깔끔하게 정리했대',
  } as const;
  for (const personality of ['chatty', 'careful', 'lazy'] as const) {
    for (const type of ['feat', 'fix', 'docs', 'test', 'refactor'] as const) {
      it(`${personality} describes ${type} deterministically without a keyword`, () => {
        const result = dialogue(personality, { ...event, type });
        expect(result).toContain(subjects[type]);
        expect(result).not.toContain('‘’');
        expect(result).toBe(dialogue(personality, { ...event, type }));
      });
    }
  }
  it.each(['chatty', 'careful', 'lazy'] as const)(
    'preserves feat and fix subjects for merge rumors in the %s voice',
    (personality) => {
      for (const [type, subject] of [
        ['feat', '새로운 것이 생겼대'],
        ['fix', '벌레를 고쳤대'],
      ] as const) {
        const result = dialogue(personality, {
          ...event,
          type,
          tags: ['merge'],
        });
        expect(result).toContain(subject);
        expect(result).toContain('모두 함께 합쳐서 축제 분위기래');
        expect(result).not.toContain('축제가 열린대');
      }
    },
  );
  it('uses only the highest-priority tag detail', () => {
    const result = dialogue('chatty', {
      ...event,
      tags: ['weekend', 'night', 'merge', 'big'],
    });
    expect(result).toContain('3줄');
    expect(result).not.toMatch(/축제|늦은 밤|주말/);
    expect(
      dialogue('chatty', { ...event, tags: ['weekend', 'night', 'merge'] }),
    ).toContain('축제 분위기');
    expect(
      dialogue('chatty', { ...event, tags: ['weekend', 'night'] }),
    ).toContain('늦은 밤');
  });
  it.each([
    ['merge', '축제'],
    ['night', '늦은 밤'],
    ['weekend', '주말'],
    ['big', '3줄'],
  ] as const)('describes the %s tag', (tag, text) => {
    expect(dialogue('chatty', { ...event, tags: [tag] })).toContain(text);
  });
  it.each(['chatty', 'careful', 'lazy'] as const)(
    'describes idle days for %s',
    (personality) => {
      expect(idleDialogue(personality, 3)).toContain('3일');
    },
  );
});

describe('rumor propagation', () => {
  const names = ['모모', '단추', '느루'];
  it.each([
    ['2026-11-20', [1, 0, 0]],
    ['2026-11-21', [1, 1, 0]],
    ['2026-11-22', [1, 1, 1]],
    ['2026-12-20', [1, 1, 1]],
  ])('knows each event at most once on %s', (date, expected) => {
    const result = knownRumors([event], names, date);
    expect(names.map((name) => result[name]?.length)).toEqual(expected);
  });
});

describe('resource conversion', () => {
  it.each([
    ['feat', { wood: 1, stone: 0, books: 0 }],
    ['fix', { wood: 0, stone: 1, books: 0 }],
    ['docs', { wood: 0, stone: 0, books: 1 }],
    ['test', { wood: 1, stone: 0, books: 0 }],
    ['refactor', { wood: 1, stone: 0, books: 0 }],
    ['chore', { wood: 1, stone: 0, books: 0 }],
    ['other', { wood: 1, stone: 0, books: 0 }],
  ] as const)('converts %s', (type, expected) => {
    expect(resources([{ ...event, type }])).toEqual(expected);
  });
  it('sums repeated resource types', () => {
    expect(
      resources([
        event,
        event,
        { ...event, type: 'docs' },
        { ...event, type: 'feat' },
      ]),
    ).toEqual({ wood: 1, stone: 2, books: 1 });
  });
});

describe('event loader validation', () => {
  it('accepts complete events', () =>
    expect(parseEvents(JSON.stringify(sampleEvents))).toEqual({
      data: sampleEvents,
      sample: false,
    }));
  it('rejects missing required fields', () => {
    const island = sampleEvents.islands[0];
    expect(
      parseEvents(
        JSON.stringify({
          ...sampleEvents,
          islands: [{ ...island, events: [{ ...event, keyword: undefined }] }],
        }),
      ).sample,
    ).toBe(true);
  });
  it('rejects a different version', () =>
    expect(
      parseEvents(JSON.stringify({ ...sampleEvents, version: 2 })).sample,
    ).toBe(true));
  it('rejects empty islands', () =>
    expect(
      parseEvents(JSON.stringify({ ...sampleEvents, islands: [] })).sample,
    ).toBe(true));
});

describe('saved progress', () => {
  it('restores all progress including the last visit', () => {
    let data = '';
    const storage = {
      getItem: () => data,
      setItem: (_key: string, value: string) => {
        data = value;
      },
    };
    const progress = {
      readRumors: ['r'],
      caughtBugs: ['b'],
      bonusStone: 2,
      lastVisitAt: '2026-11-20T12:00:00.000Z',
    };
    saveProgress(progress, storage);
    expect(loadSave(storage)).toEqual(progress);
  });
  it('migrates saves without a visit timestamp', () => {
    const storage = {
      getItem: () =>
        JSON.stringify({ readRumors: ['r'], caughtBugs: [], bonusStone: 1 }),
      setItem: () => {},
    };
    expect(loadSave(storage)).toEqual({
      readRumors: ['r'],
      caughtBugs: [],
      bonusStone: 1,
      lastVisitAt: null,
    });
  });
});
