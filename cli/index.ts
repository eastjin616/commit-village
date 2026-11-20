#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { git, load, save, syncEntries } from '../core/git';
import type { VillageEvents } from '../src/shared/events';

function parseOptions(
  args: string[],
  allowed: string[],
): { positional: string[]; options: Map<string, string> } {
  const positional: string[] = [];
  const options = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    if (!allowed.includes(arg) || options.has(arg))
      throw new Error(`알 수 없거나 중복된 옵션: ${arg}`);
    if (arg === '--all-authors') {
      options.set(arg, 'true');
      continue;
    }
    const value = args[++i];
    if (!value || value.startsWith('--'))
      throw new Error(`${arg} 값이 필요합니다.`);
    options.set(arg, value);
  }
  return { positional, options };
}
function sinceDate(value: string, now: Date): string {
  const relative = /^(\d+)d$/.exec(value);
  if (relative)
    return new Date(
      now.getTime() - Number(relative[1]) * 86400000,
    ).toISOString();
  if (
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(
      value,
    ) ||
    Number.isNaN(Date.parse(value))
  )
    throw new Error('--since에는 ISO 날짜 또는 Nd를 지정하세요.');
  return new Date(value).toISOString();
}
async function main(args: string[]): Promise<void> {
  const [command, ...rest] = args;
  const allowed =
    command === 'add'
      ? ['--name']
      : command === 'sync'
        ? ['--since', '--out', '--all-authors']
        : [];
  const { positional, options } = parseOptions(rest, allowed);
  const entries = await load();
  if (command === 'add') {
    if (positional.length !== 1 || !positional[0])
      throw new Error('사용법: cv add <repo-path> [--name <섬이름>]');
    const path = resolve(positional[0]);
    const root = (await git(path, ['rev-parse', '--show-toplevel'])).trim();
    const name = options.get('--name') ?? basename(root);
    if (
      !name.trim() ||
      entries.some((entry) => entry.name === name || entry.path === root)
    )
      throw new Error('섬 이름 또는 저장소가 비어 있거나 이미 등록되었습니다.');
    entries.push({ name, path: root });
    await save(entries);
    process.stdout.write(`${name} 등록 완료\n`);
  } else if (command === 'list') {
    if (positional.length) throw new Error('사용법: cv list');
    process.stdout.write(
      entries.map((entry) => `${entry.name}\t${entry.path}\n`).join(''),
    );
  } else if (command === 'remove') {
    if (positional.length !== 1) throw new Error('사용법: cv remove <name>');
    const filtered = entries.filter((entry) => entry.name !== positional[0]);
    if (filtered.length === entries.length)
      throw new Error('등록된 섬을 찾을 수 없습니다.');
    await save(filtered);
    process.stdout.write(`${positional[0]} 등록 해제\n`);
  } else if (command === 'sync') {
    if (positional.length)
      throw new Error(
        '사용법: cv sync [--since <ISO 날짜|Nd>] [--out <path>] [--all-authors]',
      );
    const now = new Date();
    const since = sinceDate(options.get('--since') ?? '30d', now);
    const result: VillageEvents = {
      version: 1,
      generatedAt: now.toISOString(),
      islands: [],
    };
    result.islands = await syncEntries(
      entries,
      since,
      now,
      options.has('--all-authors'),
    );
    const out = resolve(options.get('--out') ?? 'public/village-events.json');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, `${JSON.stringify(result, null, 2)}\n`);
    process.stdout.write(
      `${result.islands.length}개 섬을 동기화했습니다: ${out}\n`,
    );
  } else throw new Error('사용법: cv <add|list|remove|sync>');
}
main(process.argv.slice(2)).catch((error: unknown) => {
  process.stderr.write(
    `오류: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
