import { describe, expect, it } from 'vitest';
import { updateBedtime, updateDoorPhase } from './bedtime';
import {
  dialogue,
  festivalDialogue,
  idleDialogue,
  idleDuration,
  joinSentences,
  naturalTime,
  sleepyDialogue,
} from './dialogue';
import type { VillageEvent } from '../shared/events';

const event: VillageEvent = {
  id: '1',
  at: '2026-11-20T12:00:00Z',
  type: 'fix',
  tags: [],
  message: 'fix',
  keyword: '',
  added: 1,
  deleted: 0,
  files: 1,
};
describe('door response', () => {
  it('advances through the response and returns home', () => {
    expect(updateDoorPhase('opening', 0.3, false, false)).toBe('walkingOut');
    expect(updateDoorPhase('walkingOut', 0.8, false, false)).toBe('yawning');
    expect(updateDoorPhase('yawning', 1, false, false)).toBe('talking');
    expect(updateDoorPhase('talking', 0, true, false)).toBe('farewell');
    expect(updateDoorPhase('farewell', 0.35, true, false)).toBe('walkingHome');
    expect(updateDoorPhase('walkingHome', 0.8, true, false)).toBe('done');
    expect(updateDoorPhase('opening', 0, false, true)).toBe('talking');
    expect(updateDoorPhase('talking', 0, true, true)).toBe('done');
  });
  it('yields to dawn and festivals', () => {
    expect(updateBedtime('answeringDoor', 'chatty', true, false, 100)).toBe(
      'answeringDoor',
    );
    expect(updateBedtime('answeringDoor', 'chatty', false, false, 0)).toBe(
      'out',
    );
    expect(updateBedtime('answeringDoor', 'chatty', true, true, 0)).toBe('out');
  });
});
it.each([
  [6, '6일'],
  [7, '1주'],
  [30, '4주'],
  [60, '두 달'],
  [61, '두 달'],
])('formats %i days', (days, expected) =>
  expect(idleDuration(days)).toBe(expected),
);
it.each(['chatty', 'careful', 'lazy'] as const)(
  'keeps dialogue contexts distinct for %s',
  (personality) => {
    const rumor = dialogue(personality, event);
    const idle = idleDialogue(personality, 61);
    const lines = {
      rumor,
      idle,
      sleepyRumor: sleepyDialogue(personality, rumor),
      sleepyIdle: sleepyDialogue(personality, idle),
      festival: festivalDialogue(personality, 'festival'),
      build: dialogue(personality, { ...event, kind: 'build', build: '공방' }),
      bridge: dialogue(personality, {
        ...event,
        kind: 'bridge',
        build: '별빛',
      }),
    };
    expect(lines).toMatchSnapshot();
    for (const line of Object.values(lines))
      expect(line).not.toMatch(/[.!?]{2,}/);
    for (const line of [
      lines.idle,
      lines.sleepyIdle,
      lines.festival,
      lines.build,
      lines.bridge,
    ])
      expect(line).not.toContain('들었어?');
    expect(lines.sleepyRumor.match(/하품/g)).toHaveLength(1);
  },
);

it('joins sentence fragments without repeated punctuation or whitespace', () => {
  expect(joinSentences('  소식이 있어..  ', '  고쳤대?. ', '', ' 좋아!')).toBe(
    '소식이 있어. 고쳤대? 좋아!',
  );
});
it('formats local hours naturally', () => {
  expect(naturalTime(new Date(2026, 0, 1, 0, 30))).toBe('새벽 12시쯤');
  expect(naturalTime(new Date(2026, 0, 1, 9))).toBe('오전 9시쯤');
  expect(naturalTime(new Date(2026, 0, 1, 15))).toBe('오후 3시쯤');
  expect(naturalTime(new Date(2026, 0, 1, 21))).toBe('밤 9시쯤');
});
