export type Progress = {
  readRumors: string[];
  caughtBugs: string[];
  bonusStone: number;
  lastVisitAt: string | null;
};
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
const empty = (): Progress => ({
  readRumors: [],
  caughtBugs: [],
  bonusStone: 0,
  lastVisitAt: null,
});
export function loadSave(storage: StorageLike | undefined): Progress {
  try {
    const value: unknown = JSON.parse(
      storage?.getItem('commit-village-progress') ?? 'null',
    );
    if (
      typeof value === 'object' &&
      value !== null &&
      'readRumors' in value &&
      Array.isArray(value.readRumors) &&
      value.readRumors.every((x: unknown) => typeof x === 'string') &&
      'caughtBugs' in value &&
      Array.isArray(value.caughtBugs) &&
      value.caughtBugs.every((x: unknown) => typeof x === 'string') &&
      'bonusStone' in value &&
      typeof value.bonusStone === 'number' &&
      Number.isFinite(value.bonusStone) &&
      value.bonusStone >= 0
    )
      return {
        readRumors: value.readRumors,
        caughtBugs: value.caughtBugs,
        bonusStone: value.bonusStone,
        lastVisitAt:
          'lastVisitAt' in value &&
          typeof value.lastVisitAt === 'string' &&
          !Number.isNaN(Date.parse(value.lastVisitAt))
            ? value.lastVisitAt
            : null,
      };
  } catch {
    /* storage is optional */
  }
  return empty();
}
export function saveProgress(
  progress: Progress,
  storage: StorageLike | undefined,
): void {
  try {
    storage?.setItem('commit-village-progress', JSON.stringify(progress));
  } catch {
    /* storage is optional */
  }
}
export function browserStorage(): StorageLike | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
