import { describe, expect, it, vi } from 'vitest';
import { recipes, voices, ambientFor } from './recipes';
import {
  loadSettings,
  saveSettings,
  createGate,
  backgroundLevel,
} from './engine';

describe('sound configuration', () => {
  it('plays background only when visible and focused', () => {
    expect(backgroundLevel({ hidden: false, focused: true })).toBe(1);
    expect(backgroundLevel({ hidden: false, focused: false })).toBe(0);
    expect(backgroundLevel({ hidden: true, focused: true })).toBe(0);
    expect(backgroundLevel({ hidden: true, focused: false })).toBe(0);
  });
  it('maps named effects and distinguishes resident voices', () => {
    expect(recipes.bug.length).toBeGreaterThan(0);
    expect(recipes.landmark.length).toBeGreaterThanOrEqual(3);
    expect(voices.chatty.frequency).toBeGreaterThan(voices.careful.frequency);
    expect(voices.lazy.interval).toBeGreaterThan(voices.chatty.interval);
  });
  it('selects the ambient layer for each time', () => {
    expect((['day', 'sunset', 'night'] as const).map(ambientFor)).toEqual([
      'birds',
      'pad',
      'crickets',
    ]);
  });
  it('restores valid settings and tolerates storage errors', () => {
    const storage = {
      getItem: vi.fn(() => '{"muted":true,"volume":0.3}'),
      setItem: vi.fn(),
    };
    expect(loadSettings(storage)).toEqual({ muted: true, volume: 0.3 });
    saveSettings(storage, { muted: false, volume: 0.4 });
    expect(storage.setItem).toHaveBeenCalled();
    expect(
      loadSettings({
        getItem: () => {
          throw Error();
        },
        setItem: () => {},
      }),
    ).toEqual({ muted: false, volume: 0.4 });
  });
  it('discards effects before unlock and runs setup once after resume', async () => {
    const resume = vi.fn(async () => {});
    const action = vi.fn();
    const effect = vi.fn();
    const gate = createGate({ resume });
    gate.whenReady(action);
    gate.play(effect);
    expect(action).not.toHaveBeenCalled();
    await gate.unlock();
    expect(resume).toHaveBeenCalledOnce();
    expect(action).toHaveBeenCalledOnce();
    expect(effect).not.toHaveBeenCalled();
    await gate.unlock();
    expect(action).toHaveBeenCalledOnce();
    gate.play(effect);
    expect(effect).toHaveBeenCalledOnce();
  });
});
