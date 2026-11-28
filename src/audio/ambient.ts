import type { TimeOfDay } from '../world/timeOfDay';
import { ambientFor, tone } from './recipes';
export function createAmbient(ctx: AudioContext, destination: AudioNode) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400;
  const wave = ctx.createGain();
  wave.gain.value = 0.035;
  noise.connect(filter).connect(wave).connect(destination);
  noise.start();
  const layers = {
    birds: ctx.createGain(),
    pad: ctx.createGain(),
    crickets: ctx.createGain(),
  };
  Object.values(layers).forEach((layer) => {
    layer.gain.value = 0;
    layer.connect(destination);
  });
  let time: TimeOfDay = 'day';
  let nextBird = 0;
  let nextCricket = 0;
  let nextPad = 0;
  function setTime(value: TimeOfDay) {
    time = value;
    for (const [name, layer] of Object.entries(layers)) {
      layer.gain.cancelScheduledValues(ctx.currentTime);
      layer.gain.setTargetAtTime(
        name === ambientFor(value) ? 1 : 0,
        ctx.currentTime,
        1.2,
      );
    }
  }
  setTime(time);
  const timer = window.setInterval(() => {
    const now = ctx.currentTime;
    if (time === 'day' && now >= nextBird) {
      tone(ctx, layers.birds, 1300 + Math.random() * 300, now, 0.13, 0.018);
      tone(ctx, layers.birds, 1650, now + 0.16, 0.12, 0.012);
      nextBird = now + 6 + Math.random() * 8;
    }
    if (time === 'night' && now >= nextCricket) {
      const chirp = ctx.createBufferSource();
      chirp.buffer = buffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 4000 + Math.random() * 500;
      band.Q.value = 4;
      const envelope = ctx.createGain();
      const count = 4 + Math.floor(Math.random() * 3);
      envelope.gain.setValueAtTime(0, now);
      for (let i = 0; i < count; i++) {
        const start = now + i * 0.025;
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(0.0045, start + 0.004);
        envelope.gain.linearRampToValueAtTime(0, start + 0.015);
      }
      chirp.connect(band).connect(envelope).connect(layers.crickets);
      chirp.start(now);
      chirp.stop(now + count * 0.025);
      nextCricket = now + 4 + Math.random() * 5;
    }
    if (time === 'sunset' && now >= nextPad) {
      [196, 246.94, 293.66].forEach((f) =>
        tone(ctx, layers.pad, f, now, 4, 0.012, 'sine'),
      );
      nextPad = now + 3.8;
    }
  }, 250);
  return {
    setTime,
    dispose() {
      window.clearInterval(timer);
      noise.stop();
    },
  };
}
