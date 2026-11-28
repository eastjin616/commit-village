import { describe, expect, it } from 'vitest';
import { createConstruction } from '../game/construction/construction';
import { emptyIslandHint, siteLabel } from './island-hints';

describe('섬 안내 문구', () => {
  it('빈 섬의 마지막 커밋 기간과 기록 없음을 표시한다', () => {
    expect(emptyIslandHint({ events: [], idleDays: 63 })).toBe(
      '최근 30일 커밋 없음 · 마지막 커밋 두 달 전',
    );
    expect(emptyIslandHint({ events: [], idleDays: null })).toBe(
      '아직 커밋 기록이 없어요',
    );
    expect(emptyIslandHint({ events: [{}], idleDays: 1 })).toBeNull();
  });
  it('랜드마크 조건과 공사 상태를 표시한다', () => {
    const state = createConstruction();
    expect(siteLabel(state, 'workshop', 0)).toBe(
      '공방 예정지 · feat 커밋 3개 더 필요',
    );
    expect(siteLabel(state, 'plaza', 0)).toBe('광장 예정지 · 머지 1개 더 필요');
    state.landmarks.workshop = { kind: 'building', remaining: 1 };
    expect(siteLabel(state, 'workshop', 0)).toBe('공방 짓는 중');
    state.landmarks.workshop = { kind: 'complete' };
    expect(siteLabel(state, 'workshop', 0)).toBeNull();
  });
});
