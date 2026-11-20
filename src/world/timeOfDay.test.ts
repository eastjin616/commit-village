import { describe, expect, it } from 'vitest';
import { nextTime, themes } from './timeOfDay';

describe('time of day', () => {
  it('cycles day, sunset and night', () => {
    expect(nextTime('day')).toBe('sunset');
    expect(nextTime('sunset')).toBe('night');
    expect(nextTime('night')).toBe('day');
  });
  it('provides lighting and color values for every theme', () => {
    for (const theme of Object.values(themes)) {
      for (const value of [
        theme.label,
        theme.sky,
        theme.fog,
        theme.sea,
        theme.hemiSky,
        theme.hemiGround,
        theme.sun,
      ])
        expect(value).toBeTruthy();
      expect(theme.hemiI).toBeGreaterThan(0);
      expect(theme.sunI).toBeGreaterThan(0);
    }
  });
});
