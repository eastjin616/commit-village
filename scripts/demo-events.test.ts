import { describe, expect, it } from 'vitest';
import { parseEvents } from '../src/game/events-loader';
import { createDemoEvents } from './demo-events';

describe('demo events', () => {
  it('creates valid, deterministic fictional islands with shared days and varied events', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    const data = createDemoEvents(now);
    expect(createDemoEvents(now)).toEqual(data);
    expect(parseEvents(JSON.stringify(data)).sample).toBe(false);
    expect(data.islands.map((island) => island.name)).toEqual([
      '할일-앱',
      '작은-블로그',
      '도트파일',
    ]);
    const [app, blog, dotfiles] = data.islands;
    // 섬마다 성격이 다르다: 기능 위주 앱, 글 위주 블로그, 손보기 위주 설정 저장소.
    expect(app!.byType.feat).toBeGreaterThanOrEqual(3);
    expect(blog!.byType.docs).toBeGreaterThan(blog!.byType.feat);
    expect(dotfiles!.byType.chore).toBeGreaterThan(dotfiles!.byType.feat);
    expect(new Set(data.islands.map((island) => island.commits)).size).toBe(3);
    for (const island of data.islands) {
      expect(island.events.length).toBeGreaterThanOrEqual(5);
      expect(island.events.length).toBeLessThanOrEqual(30);
      expect(
        island.events.every(
          (event) =>
            Date.parse(event.at) <= now.getTime() &&
            Date.parse(event.at) >= now.getTime() - 14 * 86400000,
        ),
      ).toBe(true);
    }
    const shared = data.islands.map(
      (island) => new Set(island.events.map((event) => event.at.slice(0, 10))),
    );
    expect(
      [...shared[0]!].filter(
        (day) => shared[1]!.has(day) && shared[2]!.has(day),
      ),
    ).toHaveLength(3);
    const events = data.islands.flatMap((island) => island.events);
    for (const tag of ['merge', 'night', 'weekend', 'big'])
      expect(events.some((event) => event.tags.includes(tag))).toBe(true);
    expect(
      data.islands[0]!.events.some((event) => event.tags.includes('merge')),
    ).toBe(true);
    expect(JSON.stringify(data)).not.toMatch(
      /@|https?:|\/Users\/|github\.com|ghp_|sk-/i,
    );
  });
});
