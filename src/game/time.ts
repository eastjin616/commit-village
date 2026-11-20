export function dayPeriod(hour: number): 'day' | 'sunset' | 'night' {
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) {
    throw new RangeError('Hour must be between 0 and 23');
  }
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}
