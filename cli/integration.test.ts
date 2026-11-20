import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});
it('실제 저장소를 등록하고 기본 저자의 이벤트만 동기화한다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cv-test-'));
  dirs.push(dir);
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
  git('init');
  git('config', 'user.email', 'person@example.test');
  git('config', 'user.name', 'Person');
  git('commit', '--allow-empty', '-m', 'feat: 첫 기능');
  git(
    'commit',
    '--allow-empty',
    '-m',
    'fix: 다른 작성자',
    '--author',
    'Other <other@example.test>',
  );
  const out = join(dir, 'output.json');
  const run = (...args: string[]) =>
    execFileSync(
      process.execPath,
      ['--import', 'tsx', resolve('cli/index.ts'), ...args],
      { env: { ...process.env, CV_HOME: join(dir, 'home') }, encoding: 'utf8' },
    );
  run('add', dir, '--name', '섬');
  expect(run('list')).toContain('섬');
  run('sync', '--out', out);
  const json = JSON.parse(readFileSync(out, 'utf8'));
  expect(json.islands[0]).toMatchObject({
    name: '섬',
    commits: 1,
    events: [{ type: 'feat' }],
  });
  expect(JSON.stringify(json)).not.toContain(dir);
  run('sync', '--out', out, '--all-authors');
  expect(JSON.parse(readFileSync(out, 'utf8')).islands[0].commits).toBe(2);
  run('remove', '섬');
  expect(run('list')).not.toContain('섬');
});

it('기간 밖 마지막 커밋과 빈 저장소를 동기화한다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cv-idle-'));
  dirs.push(dir);
  const empty = join(dir, 'empty');
  const old = join(dir, 'old');
  for (const repo of [empty, old]) {
    execFileSync('git', ['init', repo]);
    execFileSync('git', [
      '-C',
      repo,
      'config',
      'user.email',
      'person@example.test',
    ]);
    execFileSync('git', ['-C', repo, 'config', 'user.name', 'Person']);
  }
  execFileSync(
    'git',
    ['-C', old, 'commit', '--allow-empty', '-m', 'feat: old'],
    {
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: '2000-01-01T12:00:00Z',
        GIT_COMMITTER_DATE: '2000-01-01T12:00:00Z',
      },
    },
  );
  execFileSync(
    'git',
    [
      '-C',
      old,
      'commit',
      '--allow-empty',
      '-m',
      'fix: other',
      '--author',
      'Other <other@example.test>',
    ],
    {
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: '2020-01-01T12:00:00Z',
        GIT_COMMITTER_DATE: '2020-01-01T12:00:00Z',
      },
    },
  );
  const run = (...args: string[]) =>
    execFileSync(
      process.execPath,
      ['--import', 'tsx', resolve('cli/index.ts'), ...args],
      {
        env: { ...process.env, CV_HOME: join(dir, 'home') },
        encoding: 'utf8',
      },
    );
  run('add', empty, '--name', 'empty');
  run('add', old, '--name', 'old');
  const out = join(dir, 'events.json');
  run('sync', '--since', '1d', '--out', out);
  const islands = JSON.parse(readFileSync(out, 'utf8')).islands;
  expect(islands[0]).toMatchObject({ commits: 0, idleDays: null, streak: 0 });
  expect(islands[1]).toMatchObject({ commits: 0, streak: 0 });
  expect(islands[1].idleDays).toBeGreaterThan(9000);
  run('sync', '--since', '1d', '--out', out, '--all-authors');
  expect(
    JSON.parse(readFileSync(out, 'utf8')).islands[1].idleDays,
  ).toBeLessThan(9000);
});
