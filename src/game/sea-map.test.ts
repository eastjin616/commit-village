import { describe, expect, it } from 'vitest';
import {
  seaLayout,
  moveMapSelection,
  islandSummary,
  mapBridges,
} from './sea-map';
import { createConstruction } from './construction/construction';
import type { Island } from '../shared/events';

const island: Island = {
  name: '섬',
  commits: 0,
  byType: {
    feat: 0,
    fix: 0,
    docs: 0,
    test: 0,
    refactor: 0,
    chore: 0,
    other: 0,
  },
  streak: 3,
  idleDays: null,
  events: [],
};
const progress = {
  readRumors: [],
  caughtBugs: [],
  bonusStone: 0,
  lastVisitAt: null,
};
const ledger = { version: 1 as const, pairs: {} };

describe('sea map', () => {
  it('summarizes an empty island', () => {
    expect(
      islandSummary(island, createConstruction(), ledger, progress, Date.now()),
    ).toMatchObject({
      commits: 0,
      streak: 3,
      lastCommitLabel: '커밋 없음',
      landmarksDone: 0,
      unreadRumors: 0,
      size: 0.8,
    });
  });
  it('lays out up to twelve islands without overlap', () => {
    for (let count = 1; count <= 12; count++) {
      const points = seaLayout(count);
      expect(points).toHaveLength(count);
      expect(points).toEqual(seaLayout(count));
      points.forEach((a, i) =>
        points
          .slice(i + 1)
          .forEach((b) =>
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(
              2.8,
            ),
          ),
      );
    }
  });
  it('selects the closest island in the requested direction', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: -2 },
    ];
    expect(moveMapSelection(0, 'arrowright', points)).toBe(1);
    expect(moveMapSelection(0, 'arrowup', points)).toBe(2);
    expect(moveMapSelection(0, 'arrowleft', points)).toBe(0);
  });
  it('only returns complete bridge pairs belonging to visible islands', () => {
    const pairs = {
      [JSON.stringify(['a', 'b'])]: { days: ['1', '2', '3'], announced: true },
      [JSON.stringify(['a', 'c'])]: { days: ['1'], announced: false },
    };
    expect(mapBridges(['a', 'b', 'c'], { version: 1, pairs })).toEqual([
      [0, 1],
    ]);
  });
});

it('counts recent commits, local calendar days, completed landmarks and unread rumors', () => {
  const now = new Date(2026, 10, 28, 12).getTime();
  const event = (id: string, days: number) => ({
    id,
    at: new Date(2026, 10, 28 - days, 11).toISOString(),
    type: 'feat' as const,
    tags: [],
    message: '',
    keyword: '',
    added: 0,
    deleted: 0,
    files: 0,
  });
  const data = { ...island, events: [event('today', 0), event('old', 31)] };
  const construction = createConstruction();
  construction.landmarks.workshop = { kind: 'complete' };
  const summary = islandSummary(data, construction, ledger, progress, now);
  expect(summary).toMatchObject({
    commits: 1,
    lastCommitLabel: '오늘',
    landmarksDone: 1,
    unreadRumors: 2,
  });
  expect(summary.size).toBeGreaterThan(0.8);
  expect(
    islandSummary(
      { ...data, events: [event('yesterday', 1)] },
      construction,
      ledger,
      progress,
      now,
    ).lastCommitLabel,
  ).toBe('어제');
  expect(
    islandSummary(
      { ...data, events: [event('past', 3)] },
      construction,
      ledger,
      progress,
      now,
    ).lastCommitLabel,
  ).toBe('3일 전');
  const read = { ...progress, readRumors: ['섬:모모:today'] };
  expect(
    islandSummary(
      { ...data, events: [event('today', 0)] },
      construction,
      ledger,
      read,
      now,
    ).unreadRumors,
  ).toBe(0);
});
