import { describe, expect, it } from 'vitest';
import { doorFacingTarget, updateBedtime, updateDoorPhase } from './bedtime';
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
  at: new Date(2026, 10, 20, 21).toISOString(),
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
    expect(updateDoorPhase('farewell', 0.35, true, false)).toBe('turningHome');
    expect(updateDoorPhase('turningHome', 0.19, true, false)).toBe(
      'turningHome',
    );
    expect(updateDoorPhase('turningHome', 0.2, true, false)).toBe(
      'walkingHome',
    );
    expect(updateDoorPhase('walkingHome', 0.8, true, false)).toBe('done');
    expect(updateDoorPhase('opening', 0, false, true)).toBe('talking');
    expect(updateDoorPhase('talking', 0, true, true)).toBe('done');
  });
  it.each([
    ['opening', 'front'],
    ['walkingOut', 'front'],
    ['yawning', 'player'],
    ['talking', 'player'],
    ['farewell', 'player'],
    ['turningHome', 'door'],
    ['walkingHome', 'door'],
    ['done', 'door'],
  ] as const)('faces the %2$s during %1$s', (phase, expected) => {
    expect(doorFacingTarget(phase)).toBe(expected);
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
      featMerge: dialogue(personality, {
        ...event,
        type: 'feat',
        tags: ['merge'],
        keyword: '문 두드리기',
      }),
      fixMerge: dialogue(personality, {
        ...event,
        type: 'fix',
        tags: ['merge'],
        keyword: '문 두드리기',
      }),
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
it.each(
  [
    '자정쯤',
    '새벽 1시쯤',
    '새벽 2시쯤',
    '새벽 3시쯤',
    '새벽 4시쯤',
    '새벽 5시쯤',
    '아침 6시쯤',
    '아침 7시쯤',
    '아침 8시쯤',
    '아침 9시쯤',
    '아침 10시쯤',
    '아침 11시쯤',
    '낮 12시쯤',
    '오후 1시쯤',
    '오후 2시쯤',
    '오후 3시쯤',
    '오후 4시쯤',
    '오후 5시쯤',
    '밤 6시쯤',
    '밤 7시쯤',
    '밤 8시쯤',
    '밤 9시쯤',
    '밤 10시쯤',
    '밤 11시쯤',
  ].map((expected, hour) => [hour, expected] as const),
)('formats local hour %i as %s', (hour, expected) => {
  expect(naturalTime(new Date(2026, 0, 1, hour, 30))).toBe(expected);
});
