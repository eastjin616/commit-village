import { describe, expect, it } from 'vitest';
import { festivalDialogue } from '../dialogue';

describe('festival dialogue', () => {
  it.each(['chatty', 'careful', 'lazy'] as const)(
    'uses the %s voice for a festival and a missing plaza',
    (personality) => {
      expect(festivalDialogue(personality, 'festival')).toContain('축제');
      expect(festivalDialogue(personality, 'missing-plaza')).toContain('광장');
    },
  );
});
