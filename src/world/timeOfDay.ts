export const themes = {
  day: {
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
  sunset: {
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
