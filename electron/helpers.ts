import { readdir, stat } from 'node:fs/promises';
import { basename, isAbsolute, join } from 'node:path';
import { git } from '../core/git';

export function validatePath(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !isAbsolute(value) ||
    value.length > 4096 ||
    value.includes('\0')
  )
    throw new Error('잘못된 경로입니다.');
  return value;
}
export function validatePaths(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 100)
    throw new Error('잘못된 저장소 목록입니다.');
  return value.map(validatePath);
}
export async function scanFolder(
  root: string,
): Promise<{ name: string; path: string; lastCommit: string | null }[]> {
  validatePath(root);
  const found: { name: string; path: string; lastCommit: string | null }[] = [];
  async function visit(path: string, depth: number): Promise<void> {
    let entries;
    try {
      entries = await readdir(path, { withFileTypes: true });
    } catch {
      return;
    }
    if (entries.some((entry) => entry.name === '.git')) {
      let lastCommit: string | null = null;
      try {
        lastCommit =
          (await git(path, ['log', '-1', '--format=%aI'])).trim() || null;
      } catch {
        /* empty repository */
      }
      found.push({ name: basename(path), path, lastCommit });
      return;
    }
    if (depth >= 2) return;
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        !entry.name.startsWith('.') &&
        entry.name !== 'node_modules'
      )
        await visit(join(path, entry.name), depth + 1);
    }
  }
  await stat(root);
  await visit(root, 0);
  return found;
}
export function debounceByKey(
  callback: (key: string) => void,
  delay: number,
): (key: string) => void {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  return (key) => {
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        callback(key);
      }, delay),
    );
  };
}
