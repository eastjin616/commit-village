import { describe, expect, it } from 'vitest';
import { dayPeriod } from './time';

describe('dayPeriod', () => {
  it.each([
    [0, 'night'],
    [5, 'night'],
    [6, 'day'],
    [16, 'day'],
    [17, 'sunset'],
    [19, 'sunset'],
    [20, 'night'],
    [23, 'night'],
  ] as const)('classifies hour %i as %s', (hour, expected) => {
    expect(dayPeriod(hour)).toBe(expected);
  });

  it.each([-1, 24, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid hour %s',
    (hour) => {
      expect(() => dayPeriod(hour)).toThrow();
    },
  );
});
