import type { Personality } from '../game/dialogue';
import type { TimeOfDay } from '../world/timeOfDay';
import { browserStorage } from '../game/save';
import {
  backgroundLevel,
  createGate,
  loadSettings,
  saveSettings,
} from './engine';
import { recipes, tone, voices, type SoundName } from './recipes';
import { createAmbient } from './ambient';
import { createMusic } from './music';

export function createSound(initialTime: TimeOfDay, persist = true) {
  const storage = persist ? browserStorage() : undefined;
  const settings = loadSettings(storage);
  let ctx: AudioContext | undefined;
  try {
    if (typeof AudioContext !== 'undefined') ctx = new AudioContext();
  } catch {
    /* audio unavailable */
  }
  if (!ctx)
    return {
      play: () => {},
      dialogue: () => {},
      setTime: () => {},
      festivalStart: () => {},
      festivalEnd: () => {},
      toggle: () => {
        settings.muted = !settings.muted;
        saveSettings(storage, settings);
        return settings.muted;
      },
      muted: () => settings.muted,
    };
  const context = ctx;
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -18;
  limiter.knee.value = 12;
  limiter.ratio.value = 12;
  const master = context.createGain();
  master.gain.value = settings.muted ? 0 : settings.volume;
  const background = context.createGain();
  background.gain.value = backgroundLevel({
    hidden: document.hidden,
    focused: document.hasFocus(),
  });
  master.connect(limiter).connect(context.destination);
  background.connect(master);
  const gate = createGate(context);
  let ambient: ReturnType<typeof createAmbient> | undefined;
  let music: ReturnType<typeof createMusic> | undefined;
  let time = initialTime;
  let festival = false;
  const unlock = () => {
    void gate.unlock();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  gate.whenReady(() => {
    ambient = createAmbient(context, background);
    ambient.setTime(time);
    music = createMusic(context, background);
    if (festival) music.start();
  });
  const updateBackground = () => {
    background.gain.cancelScheduledValues(context.currentTime);
    background.gain.setTargetAtTime(
      backgroundLevel({
        hidden: document.hidden,
        focused: document.hasFocus(),
      }),
      context.currentTime,
      0.3,
    );
  };
  document.addEventListener('visibilitychange', updateBackground);
  window.addEventListener('blur', updateBackground);
  window.addEventListener('focus', updateBackground);
  return {
    play(name: SoundName) {
      if (settings.muted) return;
      gate.play(() => {
        recipes[name].forEach((frequency, i) =>
          tone(
            context,
            master,
            frequency,
            context.currentTime + i * 0.1,
            0.16,
            name === 'step' ? 0.025 : 0.045,
            'triangle',
          ),
        );
      });
    },
    dialogue(voice: Personality, length: number) {
      if (settings.muted) return;
      gate.play(() => {
        const v = voices[voice];
        for (let i = 0; i < Math.min(8, Math.ceil(length / 6)); i++)
          tone(
            context,
            master,
            v.frequency * (i % 2 ? 1.04 : 1),
            context.currentTime + i * v.interval,
            0.045,
            0.015,
            v.type,
          );
      });
    },
    setTime(value: TimeOfDay) {
      time = value;
      ambient?.setTime(value);
    },
    festivalStart() {
      festival = true;
      music?.start();
    },
    festivalEnd() {
      festival = false;
      music?.stop();
    },
    toggle() {
      settings.muted = !settings.muted;
      saveSettings(storage, settings);
      master.gain.setTargetAtTime(
        settings.muted ? 0 : settings.volume,
        context.currentTime,
        0.04,
      );
      return settings.muted;
    },
    muted: () => settings.muted,
  };
}
