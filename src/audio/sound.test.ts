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
  vi.stubGlobal('document', {
    hidden: false,
    hasFocus: () => true,
    addEventListener: vi.fn(),
  });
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

it('does not persist sound changes in a no-save demo', () => {
  const setItem = vi.fn();
  vi.stubGlobal('window', { localStorage: { getItem: () => null, setItem } });
  vi.stubGlobal('AudioContext', undefined);
  const sound = createSound('night', false);
  sound.toggle();
  expect(setItem).not.toHaveBeenCalled();
});

it('fades only the background as focus and visibility change', () => {
  const windowListeners = new Map<string, () => void>();
  const documentListeners = new Map<string, () => void>();
  const gains: {
    value: number;
    setTargetAtTime: ReturnType<typeof vi.fn>;
    cancelScheduledValues: ReturnType<typeof vi.fn>;
  }[] = [];
  class FakeContext {
    currentTime = 2;
    destination = {};
    createDynamicsCompressor() {
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        connect: vi.fn().mockReturnThis(),
      };
    }
    createGain() {
      const gain = {
        value: 0,
        setTargetAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      };
      gains.push(gain);
      return { gain, connect: vi.fn().mockReturnThis() };
    }
  }
  let focused = true;
  const doc = {
    hidden: false,
    hasFocus: () => focused,
    addEventListener: (name: string, callback: () => void) =>
      documentListeners.set(name, callback),
  };
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('window', {
    addEventListener: (name: string, callback: () => void) =>
      windowListeners.set(name, callback),
  });
  vi.stubGlobal('document', doc);
  createSound('day', false);
  const [master, background] = gains;
  if (!master || !background)
    throw new Error('Expected master and background gains');
  expect(background.value).toBe(1);
  focused = false;
  windowListeners.get('blur')?.();
  expect(background.setTargetAtTime).toHaveBeenLastCalledWith(0, 2, 0.3);
  focused = true;
  doc.hidden = true;
  windowListeners.get('focus')?.();
  expect(background.setTargetAtTime).toHaveBeenLastCalledWith(0, 2, 0.3);
  doc.hidden = false;
  documentListeners.get('visibilitychange')?.();
  expect(background.setTargetAtTime).toHaveBeenLastCalledWith(1, 2, 0.3);
  expect(master.setTargetAtTime).not.toHaveBeenCalled();
});
