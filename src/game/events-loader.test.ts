import { expect, it, vi } from 'vitest';
import { loadEvents } from './events-loader';
import { sampleEvents } from './events-loader';
it('uses the desktop bridge when present and fetch otherwise', async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify(sampleEvents)));
  const desktop = { getEvents: async () => sampleEvents };
  expect((await loadEvents(desktop, fetcher)).sample).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  expect((await loadEvents(undefined, fetcher)).sample).toBe(false);
  expect(fetcher).toHaveBeenCalledOnce();
});
