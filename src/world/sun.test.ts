import { describe, expect, it } from 'vitest';
import { coordinatesForTimeZone, sunTimes } from './sun';

describe('sun times', () => {
  it.each([
    ['2026-06-21T03:00:00Z', '2026-06-20T20:11:00Z', '2026-06-21T10:57:00Z'],
    ['2026-12-21T03:00:00Z', '2026-12-20T22:43:00Z', '2026-12-21T08:17:00Z'],
  ])(
    'calculates Seoul sunrise and sunset near observed times',
    (date, rise, set) => {
      const result = sunTimes(new Date(date), 37.57, 126.98);
      expect(result).not.toBeNull();
      expect(
        Math.abs(result!.sunrise.getTime() - Date.parse(rise)),
      ).toBeLessThan(600000);
      expect(Math.abs(result!.sunset.getTime() - Date.parse(set))).toBeLessThan(
        600000,
      );
    },
  );
  it('returns null during polar day or night', () => {
    expect(sunTimes(new Date('2026-06-21T12:00:00Z'), 80, 0)).toBeNull();
    expect(sunTimes(new Date('2026-12-21T12:00:00Z'), 80, 0)).toBeNull();
  });
  it('falls back to the UTC offset for unknown zones', () => {
    expect(coordinatesForTimeZone('unknown', 330)).toEqual({
      latitude: 37,
      longitude: 82.5,
    });
  });
});
