import type { VillageEvents } from './events';
export interface VillageApi {
  getOnboardingFolder(): Promise<string | null>;
  getEvents(): Promise<VillageEvents>;
  getRepos(): Promise<{ name: string; path: string }[]>;
  scanFolder(
    path: string,
  ): Promise<{ name: string; path: string; lastCommit: string | null }[]>;
  setRepos(paths: string[]): Promise<VillageEvents>;
  pickFolder(): Promise<string | null>;
  onEventsUpdated(callback: (events: VillageEvents) => void): () => void;
}
declare global {
  interface Window {
    village?: VillageApi;
  }
}
