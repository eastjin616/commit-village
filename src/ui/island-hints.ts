import { idleDuration } from '../game/dialogue';
import {
  available,
  landmarkDefinitions,
  unlockReason,
  type Construction,
  type Landmark,
} from '../game/construction/construction';
import { missingResources } from './construction-format';

export function emptyIslandHint(island: {
  events: readonly unknown[];
  idleDays: number | null;
}): string | null {
  if (island.events.length) return null;
  return island.idleDays === null
    ? '아직 커밋 기록이 없어요'
    : `최근 30일 커밋 없음 · 마지막 커밋 ${idleDuration(island.idleDays)} 전`;
}

export function siteLabel(
  state: Construction,
  id: Landmark,
  bonusStone: number,
): string | null {
  const status = state.landmarks[id];
  const definition = landmarkDefinitions[id];
  if (status.kind === 'complete') return null;
  if (status.kind === 'building') return `${definition.name} 짓는 중`;
  const reason =
    unlockReason(state, id) ??
    missingResources(definition.cost, available(state, bonusStone));
  return `${definition.name} 예정지${reason ? ` · ${reason}` : ' · 건설할 수 있어요'}`;
}
