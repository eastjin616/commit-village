export interface Settings {
  muted: boolean;
  volume: number;
}
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
const key = 'commit-village-sound';
export function loadSettings(storage?: StorageLike): Settings {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(key) ?? 'null');
    if (
      typeof raw === 'object' &&
      raw !== null &&
      'muted' in raw &&
      'volume' in raw &&
      typeof raw.muted === 'boolean' &&
      typeof raw.volume === 'number' &&
      Number.isFinite(raw.volume) &&
      raw.volume >= 0 &&
      raw.volume <= 1
    )
      return { muted: raw.muted, volume: raw.volume };
  } catch {
    /* unavailable or invalid storage */
  }
  return { muted: false, volume: 0.4 };
}
export function saveSettings(
  storage: StorageLike | undefined,
  settings: Settings,
) {
  try {
    storage?.setItem(key, JSON.stringify(settings));
  } catch {
    /* storage unavailable */
  }
}
export function createGate(context: Pick<AudioContext, 'resume'>) {
  let unlocked = false;
  let pending: (() => void)[] = [];
  let unlocking: Promise<void> | undefined;
  return {
    whenReady(action: () => void) {
      if (unlocked) action();
      else if (pending.length < 32) pending.push(action);
    },
    play(action: () => void) {
      if (unlocked) action();
    },
    unlock() {
      if (unlocked) return Promise.resolve();
      unlocking ??= context
        .resume()
        .then(() => {
          unlocked = true;
          const actions = pending;
          pending = [];
          actions.forEach((action) => action());
        })
        .catch(() => {
          unlocking = undefined;
        });
      return unlocking;
    },
  };
}

export function backgroundLevel({
  hidden,
  focused,
}: {
  hidden: boolean;
  focused: boolean;
}): number {
  return !hidden && focused ? 1 : 0;
}
