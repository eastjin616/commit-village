import { receiveEvents, type Construction } from '../construction/construction';
import type { VillageEvent } from '../../shared/events';

export function receiveFestivalConstruction(
  state: Construction,
  events: readonly VillageEvent[],
) {
  const completed = receiveEvents(state, events);
  return {
    completed,
    plazaComplete: state.landmarks.plaza.kind === 'complete',
  };
}
