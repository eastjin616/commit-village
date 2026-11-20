import { describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createNotification, shouldHideOnClose } from './desktop';
import { readConfig, writeConfig } from '../core/config';

describe('desktop behavior', () => {
  it('groups new commits for an island in one notification', () => {
    expect(createNotification('바다', ['집', '꽃'])).toEqual({
      title: '바다 섬에 새 소문이 왔어',
      body: '모모가 새 소문을 들었어: 집 외 1개',
    });
    expect(createNotification('바다', [])).toBeNull();
  });
  it('hides on close until the app is quitting', () => {
    expect(shouldHideOnClose(false)).toBe(true);
    expect(shouldHideOnClose(true)).toBe(false);
  });
  it('migrates existing entries and preserves settings on writes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cv-config-'));
    const path = join(dir, 'config.json');
    try {
      await writeFile(path, JSON.stringify([{ name: '섬', path: '/repo' }]));
      const config = await readConfig(path);
      expect(config.notifications).toBe(true);
      await writeConfig(path, { ...config, notifications: false });
      expect(await readConfig(path)).toEqual({
        entries: config.entries,
        notifications: false,
      });
      expect(JSON.parse(await readFile(path, 'utf8')).notifications).toBe(
        false,
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
