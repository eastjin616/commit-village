import { describe, expect, it } from 'vitest';
import {
  createLedger,
  receiveMerges,
  expireFestival,
  loadFestival,
} from './festival';
import { createConstruction } from '../construction/construction';
import { receiveFestivalConstruction } from './batch';
import type { VillageEvent } from '../../shared/events';

const merge = (id: string, at = '2026-11-21T00:00:00Z'): VillageEvent => ({
  id,
  at,
  type: 'other',
  tags: ['merge'],
  message: '',
  keyword: id,
  added: 0,
  deleted: 0,
  files: 0,
});

describe('festival ledger', () => {
  it('consumes merges before the plaza is complete without replaying them', () => {
    const ledger = createLedger();
    expect(receiveMerges(ledger, [merge('a')], false, 1000, null).kind).toBe(
      'missing-plaza',
    );
    expect(receiveMerges(ledger, [merge('a')], true, 2000, null).kind).toBe(
      'none',
    );
  });
  it('starts once for multiple new merges and picks the newest', () => {
    const ledger = createLedger();
    const result = receiveMerges(
      ledger,
      [merge('a'), merge('b', '2026-11-21T01:00:00Z')],
      true,
      1000,
      null,
    );
    expect(result.kind).toBe('started');
    if (result.kind === 'started') expect(result.active.keyword).toBe('b');
    expect(ledger.count).toBe(1);
    expect(
      receiveMerges(ledger, [merge('a'), merge('b')], true, 2000, null).kind,
    ).toBe('none');
  });
  it('extends an active festival and expires after 60 seconds', () => {
    const ledger = createLedger();
    const start = receiveMerges(ledger, [merge('a')], true, 1000, null);
    if (start.kind !== 'started') throw new Error('not started');
    const next = receiveMerges(ledger, [merge('b')], true, 3000, start.active);
    expect(next.kind).toBe('extended');
    if (next.kind !== 'extended') throw new Error('not extended');
    expect(expireFestival(next.active, 62999)).not.toBeNull();
    expect(expireFestival(next.active, 63000)).toBeNull();
    expect(ledger.count).toBe(1);
  });
  it('initializes old saves with existing merges already seen', () => {
    const ledger = loadFestival(undefined, 'island', [merge('old')]);
    expect(receiveMerges(ledger, [merge('old')], true, 1000, null).kind).toBe(
      'none',
    );
  });
});

describe('construction and festival batch', () => {
  it('celebrates the batch that completes the plaza, regardless of event order', () => {
    for (const events of [
      [merge('m'), merge('n')],
      [merge('n'), merge('m')],
    ]) {
      const construction = createConstruction();
      construction.landmarks.plaza = { kind: 'building', remaining: 1 };
      const ledger = createLedger();
      const batch = receiveFestivalConstruction(construction, events);
      expect(batch.completed).toContain('plaza');
      expect(
        receiveMerges(ledger, events, batch.plazaComplete, 1000, null).kind,
      ).toBe('started');
    }
  });
  it('consumes the batch when the plaza remains incomplete', () => {
    const construction = createConstruction();
    construction.landmarks.plaza = { kind: 'building', remaining: 2 };
    const ledger = createLedger();
    const events = [merge('m')];
    const batch = receiveFestivalConstruction(construction, events);
    expect(
      receiveMerges(ledger, events, batch.plazaComplete, 1000, null).kind,
    ).toBe('missing-plaza');
    expect(receiveMerges(ledger, events, true, 2000, null).kind).toBe('none');
  });
});
