import { describe, expect, it } from 'vitest';
import {
  gameKey,
  zoomFromDelta,
  clampZoom,
  wheelZoomDelta,
  zoomPercent,
} from './input';

describe('게임 입력', () => {
  it('한글 조합 중에도 물리 키로 판정한다', () => {
    expect(gameKey({ code: 'KeyG', key: 'ㅎ', isComposing: true })).toBe('g');
    expect(gameKey({ code: 'KeyH', key: 'ㅗ', isComposing: true })).toBe('h');
    expect(gameKey({ code: 'KeyM', key: 'ㅡ', isComposing: true })).toBe('m');
    expect(gameKey({ code: 'KeyW', key: 'ㅈ', isComposing: false })).toBe('w');
    expect(gameKey({ code: 'Digit1', key: '1', isComposing: false })).toBe('1');
    expect(gameKey({ code: 'Space', key: ' ', isComposing: true })).toBe(
      'space',
    );
  });
  it('핀치는 열 배로 적용하고 일반 휠은 이벤트당 델타를 제한한다', () => {
    expect(wheelZoomDelta(5, true)).toBe(50);
    expect(wheelZoomDelta(-5, true)).toBe(-50);
    expect(wheelZoomDelta(30, false)).toBe(30);
    expect(wheelZoomDelta(500, false)).toBe(100);
    expect(wheelZoomDelta(-500, false)).toBe(-100);
  });
  it('카메라 거리 배율을 보이는 크기의 퍼센트로 변환한다', () => {
    expect(zoomPercent(0.6)).toBe(167);
    expect(zoomPercent(1)).toBe(100);
    expect(zoomPercent(1.8)).toBe(56);
    expect(zoomPercent(1.6)).toBe(63);
  });
  it('줌 델타 방향과 범위를 적용한다', () => {
    expect(zoomFromDelta(1, 100)).toBeGreaterThan(1);
    expect(zoomFromDelta(1, -100)).toBeLessThan(1);
    expect(clampZoom(99)).toBe(1.8);
    expect(clampZoom(0)).toBe(0.6);
    expect(clampZoom(NaN)).toBe(1);
  });
});
