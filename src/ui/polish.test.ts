import { describe, expect, it } from 'vitest';
import { formatDialogTime } from './dialog';
import { homeLabel, residentLabel } from './labels';

describe('formatDialogTime', () => {
  const now = new Date(2026, 10, 21, 12, 0);
  it.each([
    [new Date(2026, 10, 21, 0, 43), '오늘 00:43'],
    [new Date(2026, 10, 20, 23, 41), '어제 23:41'],
    [new Date(2026, 10, 18, 23, 59), '3일 전'],
    [new Date(2026, 10, 15, 0, 0), '6일 전'],
    [new Date(2026, 10, 14, 0, 0), '11월 14일'],
    [new Date(2026, 10, 2, 0, 0), '11월 2일'],
  ])('formats %s as %s', (date, expected) => {
    expect(formatDialogTime(date, now)).toBe(expected);
  });
  it('handles a calendar day across the year boundary', () => {
    expect(
      formatDialogTime(
        new Date(2025, 11, 31, 23, 41),
        new Date(2026, 0, 1, 0, 1),
      ),
    ).toBe('어제 23:41');
  });
});

describe('residentLabel', () => {
  it('hides unread indicator while talking and restores it after closing', () => {
    expect(residentLabel('모모', true, true)).toBe('모모');
    expect(residentLabel('모모', true, false)).toBe('! 모모');
    expect(residentLabel('모모', false, false)).toBe('모모');
  });
});

describe('homeLabel', () => {
  it('shows unread news or a sleeping indicator for a resident inside', () => {
    expect(homeLabel('모모네 집', true)).toBe('! 모모네 집');
    expect(homeLabel('모모네 집', false)).toBe('모모네 집 · zZ');
  });
});
