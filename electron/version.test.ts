import { expect, it } from 'vitest';
import { formatVersion } from './version';

it('formats the application version and build date for the tray', () => {
  expect(formatVersion('0.1.0', '2026-11-28')).toBe(
    '커밋 마을 v0.1.0 · 2026-11-28',
  );
});
