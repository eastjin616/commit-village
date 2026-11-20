import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  scanFolder,
  validatePath,
  validatePaths,
  debounceByKey,
} from './helpers';

describe('desktop helpers', () => {
  it('finds repositories at most two levels deep and skips hidden folders', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cv-scan-'));
    try {
      for (const name of [
        'one',
        'group/two',
        'a/b/too-deep',
        '.hidden/repo',
        'node_modules/repo',
      ]) {
        const dir = join(root, name);
        await mkdir(dir, { recursive: true });
        execFileSync('git', ['init', '-q', dir]);
      }
      expect((await scanFolder(root)).map((r) => r.name).sort()).toEqual([
        'one',
        'two',
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it('rejects invalid paths and oversized arrays', () => {
    expect(() => validatePath('../relative')).toThrow();
    expect(() => validatePath('/tmp/\0')).toThrow();
    expect(() => validatePaths(Array(101).fill('/tmp/a'))).toThrow();
    expect(validatePaths(['/tmp/a'])).toEqual(['/tmp/a']);
  });
  it('debounces independently by repository', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const schedule = debounceByKey((key) => calls.push(key), 1500);
    schedule('a');
    schedule('b');
    schedule('a');
    vi.advanceTimersByTime(1500);
    expect(calls.sort()).toEqual(['a', 'b']);
    vi.useRealTimers();
  });
});
