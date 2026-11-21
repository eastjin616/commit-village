export const eventTypes = [
  'feat',
  'fix',
  'docs',
  'test',
  'refactor',
  'chore',
  'other',
] as const;
export type EventType = (typeof eventTypes)[number];
export type EventTag = 'merge' | 'night' | 'weekend' | 'big';
export interface VillageEvent {
  id: string;
  kind?: 'build' | 'bridge';
  build?: string;
  at: string;
  type: EventType;
  tags: EventTag[];
  message: string;
  keyword: string;
  added: number;
  deleted: number;
  files: number;
}
export interface Island {
  name: string;
  commits: number;
  byType: Record<EventType, number>;
  streak: number;
  idleDays: number | null;
  events: VillageEvent[];
}
export interface VillageEvents {
  version: 1;
  generatedAt: string;
  islands: Island[];
}
