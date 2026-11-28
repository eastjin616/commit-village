import type { TimeOfDay } from '../world/timeOfDay';

export const recipes = {
  knock: [160, 130],
  step: [180],
  jump: [330, 440],
  bug: [660, 880],
  resource: [523, 659],
  open: [392, 494],
  close: [494, 392],
  place: [440, 554],
  remove: [554, 440],
  invalid: [180, 150],
  landmark: [392, 494, 587, 784],
  bridge: [330, 440, 554, 660],
} satisfies Record<string, number[]>;
export type SoundName = keyof typeof recipes;
export const voices = {
  chatty: { frequency: 740, interval: 0.055, type: 'sine' },
  careful: { frequency: 540, interval: 0.075, type: 'triangle' },
  lazy: { frequency: 360, interval: 0.11, type: 'sine' },
  passionate: { frequency: 620, interval: 0.065, type: 'triangle' },
} satisfies Record<
  string,
  { frequency: number; interval: number; type: OscillatorType }
>;
export function ambientFor(time: TimeOfDay): 'birds' | 'pad' | 'crickets' {
  return time === 'day' ? 'birds' : time === 'sunset' ? 'pad' : 'crickets';
}
export function tone(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  at: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.01);
}
