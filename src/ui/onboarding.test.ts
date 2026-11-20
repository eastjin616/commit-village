import { describe, expect, it } from 'vitest';
import { prepareRepos, relativeCommitDate, selectionState } from './onboarding';

describe('onboarding repository selection', () => {
  it('sorts recent commits first and selects only commits within 30 days', () => {
    const now = new Date('2026-11-21T12:00:00Z');
    const repos = prepareRepos(
      [
        { name: 'empty', path: '/empty', lastCommit: null },
        { name: 'old', path: '/old', lastCommit: '2026-10-21T12:00:00Z' },
        { name: 'recent', path: '/recent', lastCommit: '2026-11-20T12:00:00Z' },
      ],
      now,
    );
    expect(repos.map(({ name, selected }) => [name, selected])).toEqual([
      ['recent', true],
      ['old', false],
      ['empty', false],
    ]);
    expect(relativeCommitDate('2026-11-20T12:00:00Z', now)).toBe('어제 커밋');
    expect(relativeCommitDate(null, now)).toBe('아직 커밋이 없어요');
  });
});

describe('selectionState', () => {
  it('disables start when nothing is selected', () => {
    expect(selectionState([false, false])).toEqual({
      count: 0,
      canStart: false,
    });
  });

  it('counts selected repositories and enables start', () => {
    expect(selectionState([true, false, true])).toEqual({
      count: 2,
      canStart: true,
    });
  });
});
