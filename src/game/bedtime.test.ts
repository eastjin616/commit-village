import { describe, expect, it } from 'vitest';
import {
  doorAnswerPoint,
  homeRoute,
  initialBedtime,
  updateBedtime,
} from './bedtime';

describe('bedtime', () => {
  it('starts inside at night and outside by day', () => {
    expect(initialBedtime(true)).toBe('inside');
    expect(initialBedtime(false)).toBe('out');
  });
  it('sends careful residents home first and chatty residents last', () => {
    expect(updateBedtime('out', 'careful', true, false, 6)).toBe('goingHome');
    expect(updateBedtime('out', 'lazy', true, false, 6)).toBe('out');
    expect(updateBedtime('out', 'chatty', true, false, 30)).toBe('goingHome');
  });
  it('reverses the order at dawn and interrupts sleep for festivals', () => {
    expect(updateBedtime('inside', 'chatty', false, false, 6)).toBe(
      'comingOut',
    );
    expect(updateBedtime('inside', 'careful', false, false, 6)).toBe('inside');
    expect(updateBedtime('inside', 'careful', true, true, 0)).toBe('comingOut');
    expect(updateBedtime('goingHome', 'careful', true, true, 0)).toBe('out');
  });
});

it('routes around a house instead of walking through it', () => {
  const route = homeRoute({ x: -4, z: 0 }, { x: 4, z: 0 }, [
    { x: 0, z: 0, r: 1.5 },
  ]);
  expect(route.length).toBeGreaterThan(1);
  expect(route.at(-1)).toEqual({ x: 4, z: 0 });
  expect(route.every((point) => Math.hypot(point.x, point.z) >= 1.95)).toBe(
    true,
  );
});

it('returns home after a nighttime festival and reverses a walk at dawn', () => {
  expect(updateBedtime('out', 'careful', true, false, 4)).toBe('out');
  expect(updateBedtime('out', 'careful', true, false, 5)).toBe('goingHome');
  expect(updateBedtime('goingHome', 'careful', false, false, 0)).toBe('out');
  expect(updateBedtime('comingOut', 'lazy', true, false, 0)).toBe('goingHome');
});

it('places the answer point between door and player with a safe gap', () => {
  expect(doorAnswerPoint({ x: 0, z: 0 }, { x: 0, z: 2.5 })).toEqual({
    x: 0,
    z: 1,
  });
  expect(doorAnswerPoint({ x: 0, z: 0 }, { x: 0, z: 1.5 })).toEqual({
    x: 0,
    z: 0,
  });
  const near = doorAnswerPoint({ x: 0, z: 0 }, { x: 0, z: 0.5 });
  expect(Math.hypot(near.x, near.z - 0.5)).toBeCloseTo(1.5);
});
