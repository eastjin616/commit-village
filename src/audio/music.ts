import { tone } from './recipes';
export function createMusic(ctx: AudioContext, destination: AudioNode) {
  let timer: number | undefined;
  let beat = 0;
  const notes = [
    523, 659, 784, 659, 587, 698, 880, 698, 659, 784, 988, 784, 587, 659, 523,
    392,
  ];
  return {
    start() {
      if (timer !== undefined) return;
      beat = 0;
      const play = () => {
        tone(
          ctx,
          destination,
          notes[beat % notes.length] ?? 523,
          ctx.currentTime,
          0.22,
          0.025,
          'triangle',
        );
        beat++;
      };
      play();
      timer = window.setInterval(play, 375);
    },
    stop() {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
    },
  };
}
