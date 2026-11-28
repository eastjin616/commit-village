import { expect, it } from 'vitest';
import { sleepyDialogue } from './dialogue';

it('adds a personality-specific sleepy greeting without changing the original line', () => {
  const lines = (['chatty', 'careful', 'lazy'] as const).map((voice) =>
    sleepyDialogue(voice, '다리가 완성됐대!'),
  );
  expect(new Set(lines).size).toBe(3);
  for (const line of lines) expect(line).toContain('다리가 완성됐대!');
});
