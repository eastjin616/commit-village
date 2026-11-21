import { afterEach, expect, it, vi } from 'vitest';
import { createSound } from './index';

vi.mock('./ambient', () => ({ createAmbient: () => ({ setTime() {} }) }));
vi.mock('./music', () => ({ createMusic: () => ({ start() {}, stop() {} }) }));

afterEach(() => vi.unstubAllGlobals());

it('creates no effect oscillator while muted, but plays after unmuting', async () => {
  const listeners = new Map<string, () => void>();
  const param = { value: 0, setTargetAtTime: vi.fn() };
  const node = { gain: param, connect: vi.fn().mockReturnThis() };
  const oscillator = vi.fn(() => ({
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn().mockReturnValue(node),
    start: vi.fn(),
    stop: vi.fn(),
  }));
  class FakeContext {
    currentTime = 0;
    destination = {};
    resume = vi.fn(async () => {});
    createDynamicsCompressor() {
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        connect: vi.fn().mockReturnThis(),
      };
    }
    createGain() {
      return node;
    }
    createOscillator = oscillator;
  }
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('window', {
    localStorage: {
      getItem: () => '{"muted":true,"volume":0.4}',
      setItem: vi.fn(),
    },
    addEventListener: (name: string, callback: () => void) =>
      listeners.set(name, callback),
  });
  vi.stubGlobal('document', { hidden: false, addEventListener: vi.fn() });
  const sound = createSound('day');
  listeners.get('keydown')?.();
  await Promise.resolve();
  sound.play('bug');
  sound.dialogue('chatty', 12);
  expect(oscillator).not.toHaveBeenCalled();
  sound.toggle();
  // The fake envelope supplies the scheduling methods used by tone.
  Object.assign(param, {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  sound.play('bug');
  expect(oscillator).toHaveBeenCalled();
});
