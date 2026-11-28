/** Representative city coordinates, not the user's location. Offset is minutes east of UTC. */
const zones: Record<string, [number, number]> = {
  'Asia/Seoul': [37.57, 126.98],
  'Asia/Tokyo': [35.68, 139.69],
  'Asia/Shanghai': [31.23, 121.47],
  'Asia/Hong_Kong': [22.32, 114.17],
  'Asia/Singapore': [1.35, 103.82],
  'Asia/Kolkata': [19.08, 72.88],
  'Asia/Dubai': [25.2, 55.27],
  'Asia/Bangkok': [13.76, 100.5],
  'America/New_York': [40.71, -74.01],
  'America/Los_Angeles': [34.05, -118.24],
  'America/Chicago': [41.88, -87.63],
  'America/Denver': [39.74, -104.99],
  'America/Toronto': [43.65, -79.38],
  'America/Vancouver': [49.28, -123.12],
  'America/Sao_Paulo': [-23.55, -46.63],
  'Europe/London': [51.51, -0.13],
  'Europe/Berlin': [52.52, 13.4],
  'Europe/Paris': [48.86, 2.35],
  'Europe/Moscow': [55.76, 37.62],
  'Australia/Sydney': [-33.87, 151.21],
  'Pacific/Auckland': [-36.85, 174.76],
};
export function coordinatesForTimeZone(zone: string, offsetMinutes: number) {
  const [latitude, longitude] = zones[zone] ?? [37, offsetMinutes / 4];
  return { latitude, longitude };
}

/** Approximate solar transit and official sunrise/sunset (-0.833 degrees). */
export function sunTimes(
  date: Date,
  latitude: number,
  longitude: number,
): { sunrise: Date; sunset: Date } | null {
  const rad = Math.PI / 180;
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) /
      86400000 +
    2440587.5;
  const n = Math.round(day - 2451545.0009 + longitude / 360);
  const star = 2451545.0009 - longitude / 360 + n;
  const mean = (357.5291 + 0.98560028 * (star - 2451545)) * rad;
  const center =
    1.9148 * Math.sin(mean) +
    0.02 * Math.sin(2 * mean) +
    0.0003 * Math.sin(3 * mean);
  const lambda = (mean / rad + center + 180 + 102.9372) * rad;
  const transit =
    star + 0.0053 * Math.sin(mean) - 0.0069 * Math.sin(2 * lambda);
  const declination = Math.asin(Math.sin(lambda) * Math.sin(23.44 * rad));
  const cosHour =
    (Math.sin(-0.833 * rad) -
      Math.sin(latitude * rad) * Math.sin(declination)) /
    (Math.cos(latitude * rad) * Math.cos(declination));
  if (cosHour < -1 || cosHour > 1 || !Number.isFinite(cosHour)) return null;
  const fraction = Math.acos(cosHour) / (2 * Math.PI);
  const toDate = (julian: number) => new Date((julian - 2440587.5) * 86400000);
  return {
    sunrise: toDate(transit - fraction),
    sunset: toDate(transit + fraction),
  };
}
