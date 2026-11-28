export const themes = {
  day: {
    lantern: 0,
    label: '낮',
    sky: '#BFE7F0',
    fog: '#BFE7F0',
    sea: '#8FD3E0',
    hemiSky: '#FFFFFF',
    hemiGround: '#9BD17A',
    hemiI: 1.1,
    sun: '#FFFFFF',
    sunI: 1.7,
    night: false,
  },
  dawn: {
    lantern: 0.6,
    label: '새벽',
    sky: '#D8B7D6',
    fog: '#D8B7D6',
    sea: '#9C9FC8',
    hemiSky: '#E8C7E3',
    hemiGround: '#879B91',
    hemiI: 0.85,
    sun: '#EFBFD4',
    sunI: 1.0,
    night: false,
  },
  sunset: {
    lantern: 0.6,
    label: '노을',
    sky: '#F6C2A4',
    fog: '#F6C2A4',
    sea: '#E9A88E',
    hemiSky: '#FFD8B8',
    hemiGround: '#A9C46E',
    hemiI: 0.95,
    sun: '#FFB27A',
    sunI: 1.35,
    night: false,
  },
  night: {
    lantern: 1,
    label: '밤',
    sky: '#1F2B4A',
    fog: '#1F2B4A',
    sea: '#34497A',
    hemiSky: '#7A8CC8',
    hemiGround: '#3E5A44',
    hemiI: 0.7,
    sun: '#AFC2FF',
    sunI: 0.45,
    night: true,
  },
};
export type TimeOfDay = keyof typeof themes;
export function nextTime(time: TimeOfDay): TimeOfDay {
  return time === 'day' ? 'sunset' : time === 'sunset' ? 'night' : 'day';
}

export type SkyBlend = {
  phase: TimeOfDay;
  blend: { from: TimeOfDay; to: TimeOfDay; ratio: number };
  night: boolean;
};
export function skyAt(now: Date, sunrise: Date, sunset: Date): SkyBlend {
  const minute = 60000;
  const rise = (now.getTime() - sunrise.getTime()) / minute;
  const set = (now.getTime() - sunset.getTime()) / minute;
  let from: TimeOfDay;
  let to: TimeOfDay;
  let ratio: number;
  if (rise < -40 || set >= 40) [from, to, ratio] = ['night', 'night', 0];
  else if (rise < 0) [from, to, ratio] = ['night', 'dawn', (rise + 40) / 40];
  else if (rise < 40) [from, to, ratio] = ['dawn', 'day', rise / 40];
  else if (set < -40) [from, to, ratio] = ['day', 'day', 0];
  else if (set < 0) [from, to, ratio] = ['day', 'sunset', (set + 40) / 40];
  else [from, to, ratio] = ['sunset', 'night', set / 40];
  return {
    phase: ratio >= 0.5 ? to : from,
    blend: { from, to, ratio },
    night: from === 'night' ? ratio < 0.5 : to === 'night' && ratio >= 0.5,
  };
}
export function blendNumber(from: number, to: number, ratio: number): number {
  return from + (to - from) * Math.max(0, Math.min(1, ratio));
}
export function blendColor(from: string, to: string, ratio: number): string {
  const a = Number.parseInt(from.slice(1), 16),
    b = Number.parseInt(to.slice(1), 16);
  return (
    '#' +
    [16, 8, 0]
      .map((shift) =>
        Math.round(blendNumber((a >> shift) & 255, (b >> shift) & 255, ratio))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
export type TimeMode = 'auto' | 'day' | 'sunset' | 'night';
export function nextMode(mode: TimeMode): TimeMode {
  return mode === 'auto'
    ? 'day'
    : mode === 'day'
      ? 'sunset'
      : mode === 'sunset'
        ? 'night'
        : 'auto';
}
