import { eventTypes, type VillageEvents } from '../shared/events';

const sampleAt = new Date(Date.now() - 86400000).toISOString();
export const sampleEvents: VillageEvents = {
  version: 1,
  generatedAt: sampleAt,
  islands: [
    {
      name: '커밋 마을',
      commits: 1,
      byType: {
        feat: 0,
        fix: 1,
        docs: 0,
        test: 0,
        refactor: 0,
        chore: 0,
        other: 0,
      },
      streak: 1,
      idleDays: 1,
      events: [
        {
          id: 'sample-fix',
          at: sampleAt,
          type: 'fix',
          tags: [],
          message: 'fix: 작은 문제 고치기',
          keyword: '작은 문제',
          added: 1,
          deleted: 1,
          files: 1,
        },
      ],
    },
  ],
};
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const number = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const date = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));
function valid(value: unknown): value is VillageEvents {
  if (
    !record(value) ||
    value.version !== 1 ||
    !date(value.generatedAt) ||
    !Array.isArray(value.islands) ||
    !value.islands.length
  )
    return false;
  return value.islands.every(
    (island: unknown) =>
      record(island) &&
      typeof island.name === 'string' &&
      number(island.commits) &&
      number(island.streak) &&
      (island.idleDays === null || number(island.idleDays)) &&
      record(island.byType) &&
      eventTypes.every(
        (type) => record(island.byType) && number(island.byType[type]),
      ) &&
      Array.isArray(island.events) &&
      island.events.every(
        (event: unknown) =>
          record(event) &&
          typeof event.id === 'string' &&
          date(event.at) &&
          eventTypes.some((type) => type === event.type) &&
          Array.isArray(event.tags) &&
          event.tags.every((tag: unknown) =>
            ['merge', 'night', 'weekend', 'big'].includes(String(tag)),
          ) &&
          typeof event.message === 'string' &&
          typeof event.keyword === 'string' &&
          number(event.added) &&
          number(event.deleted) &&
          number(event.files),
      ),
  );
}
export function parseEvents(raw: string): {
  data: VillageEvents;
  sample: boolean;
} {
  try {
    const data: unknown = JSON.parse(raw);
    if (valid(data)) return { data, sample: false };
  } catch {
    /* use sample */
  }
  return { data: sampleEvents, sample: true };
}
export async function loadEvents(
  desktop:
    { getEvents(): Promise<VillageEvents> } | undefined = typeof window ===
  'undefined'
    ? undefined
    : window.village,
  fetcher: typeof fetch = fetch,
): Promise<{
  data: VillageEvents;
  sample: boolean;
}> {
  if (desktop) return { data: await desktop.getEvents(), sample: false };
  try {
    const response = await fetcher('./village-events.json');
    if (response.ok) return parseEvents(await response.text());
  } catch {
    /* use sample */
  }
  return { data: sampleEvents, sample: true };
}
