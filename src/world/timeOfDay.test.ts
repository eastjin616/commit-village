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

import { blendColor, blendNumber, skyAt } from './timeOfDay';
describe('automatic sky', () => {
  const sunrise = new Date('2026-06-21T05:00:00Z');
  const sunset = new Date('2026-06-21T19:00:00Z');
  it('transitions through dawn and sunset', () => {
    expect(skyAt(new Date('2026-06-21T04:20:00Z'), sunrise, sunset).phase).toBe(
      'night',
    );
    expect(skyAt(sunrise, sunrise, sunset).phase).toBe('dawn');
    expect(skyAt(new Date('2026-06-21T05:40:00Z'), sunrise, sunset).phase).toBe(
      'day',
    );
    expect(skyAt(sunset, sunrise, sunset).phase).toBe('sunset');
    expect(skyAt(new Date('2026-06-21T19:30:00Z'), sunrise, sunset).night).toBe(
      true,
    );
  });
  it('interpolates colors and intensity', () => {
    expect(blendColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(blendNumber(0.5, 1.5, 0.25)).toBe(0.75);
  });
});

import { nextMode } from './timeOfDay';
it('cycles automatic and fixed modes', () => {
  expect(nextMode('auto')).toBe('day');
  expect(nextMode('day')).toBe('sunset');
  expect(nextMode('sunset')).toBe('night');
  expect(nextMode('night')).toBe('auto');
});
