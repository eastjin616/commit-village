import type { Resources } from '../game/resources';

const resourceNames = [
  ['wood', '목재'],
  ['stone', '돌'],
  ['books', '책'],
] as const;

export function resourceLines(
  cost: Resources,
  balance: Resources,
): { cost: string; balance: string } {
  const required = resourceNames.filter(([key]) => cost[key] > 0);
  return {
    cost: required.map(([key, name]) => `${name} ${cost[key]}`).join(' · '),
    balance: required
      .map(([key, name]) => `${name} ${balance[key]}`)
      .join(' · '),
  };
}
export function missingResources(
  cost: Resources,
  balance: Resources,
): string | null {
  return (
    resourceNames
      .flatMap(([key, name]) =>
        cost[key] > balance[key]
          ? [`${name} ${cost[key] - balance[key]}개 더 필요`]
          : [],
      )
      .join(' · ') || null
  );
}
