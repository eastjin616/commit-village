import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { parseGitLog, summarize } from './events';
import type { Island } from '../src/shared/events';

const exec = promisify(execFile);
export type Entry = { name: string; path: string };
const home = resolve(
  process.env.CV_HOME || resolve(homedir(), '.commit-village'),
);
const configPath = resolve(home, 'config.json');

export async function git(path: string, args: string[]): Promise<string> {
  const { stdout } = await exec('git', ['-C', path, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}
export async function load(): Promise<Entry[]> {
  let raw: string;
  try {
    raw = await readFile(configPath, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
      return [];
    throw error;
  }
  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (e: unknown) =>
        typeof e === 'object' &&
        e !== null &&
        'name' in e &&
        typeof e.name === 'string' &&
        'path' in e &&
        typeof e.path === 'string',
    )
  )
    throw new Error('설정 파일 형식이 올바르지 않습니다.');
  return parsed;
}
export async function save(entries: Entry[]): Promise<void> {
  await mkdir(home, { recursive: true });
  await writeFile(configPath, `${JSON.stringify(entries, null, 2)}\n`, {
    mode: 0o600,
  });
}
export async function syncEntries(
  entries: Entry[],
  since: string,
  now: Date,
  allAuthors = false,
): Promise<Island[]> {
  const islands: Island[] = [];
  for (const entry of entries) {
    let email = '';
    if (!allAuthors) {
      try {
        email = (await git(entry.path, ['config', 'user.email'])).trim();
      } catch {
        throw new Error(`${entry.name}: git user.email이 설정되지 않았습니다.`);
      }
      if (!email)
        throw new Error(`${entry.name}: git user.email이 설정되지 않았습니다.`);
    }
    await git(entry.path, ['rev-parse', '--git-dir']);
    let hasHead = true;
    try {
      await git(entry.path, ['rev-parse', '--verify', '--quiet', 'HEAD']);
    } catch {
      hasHead = false;
    }
    const authorArgs = allAuthors
      ? []
      : [
          '--regexp-ignore-case',
          `--author=<${email.replace(/[.*[\\^$]/g, '\\$&')}>$`,
        ];
    const latestAt = hasHead
      ? (
          await git(entry.path, ['log', '-1', ...authorArgs, '--format=%aI'])
        ).trim() || null
      : null;
    const log = hasHead
      ? await git(entry.path, [
          '-c',
          'core.quotePath=false',
          'log',
          `--since=${since}`,
          '--format=%x1e%H%x1f%aI%x1f%s%x1f%P%x1f%ae',
          '--numstat',
          '--no-renames',
        ])
      : '';
    const records = log
      .split('\x1e')
      .filter(Boolean)
      .filter(
        (record) =>
          allAuthors ||
          record.split('\n')[0]?.split('\x1f')[4]?.trim().toLowerCase() ===
            email.toLowerCase(),
      );
    islands.push(
      summarize(
        entry.name,
        parseGitLog(records.map((record) => `\x1e${record}`).join('')),
        now,
        latestAt,
      ),
    );
  }
  return islands;
}
