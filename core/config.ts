import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Entry } from './git';

export type Config = { entries: Entry[]; notifications: boolean };
export async function readConfig(path: string): Promise<Config> {
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
      return { entries: [], notifications: true };
    throw error;
  }
  const parsed: unknown = JSON.parse(raw);
  const entries: unknown = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && 'entries' in parsed
      ? parsed.entries
      : null;
  const notifications: unknown = Array.isArray(parsed)
    ? true
    : typeof parsed === 'object' && parsed !== null && 'notifications' in parsed
      ? parsed.notifications
      : true;
  if (
    !Array.isArray(entries) ||
    !entries.every(
      (entry: unknown) =>
        typeof entry === 'object' &&
        entry !== null &&
        'name' in entry &&
        typeof entry.name === 'string' &&
        'path' in entry &&
        typeof entry.path === 'string',
    ) ||
    typeof notifications !== 'boolean'
  )
    throw new Error('설정 파일 형식이 올바르지 않습니다.');
  return { entries, notifications };
}
export async function writeConfig(path: string, config: Config): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(config, null, 2)}\n`, {
    mode: 0o600,
  });
}
