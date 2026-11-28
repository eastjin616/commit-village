import {
  eventTypes,
  type EventTag,
  type EventType,
  type Island,
  type VillageEvent,
} from '../src/shared/events';

export interface Commit {
  hash: string;
  at: string;
  subject: string;
  parents: number;
  added: number;
  deleted: number;
  paths: string[];
}

export function parseGitLog(output: string): Commit[] {
  return output
    .split('\x1e')
    .filter(Boolean)
    .map((record) => {
      const [header = '', ...lines] = record.trim().split('\n');
      const [hash = '', at = '', subject = '', parents = ''] =
        header.split('\x1f');
      let added = 0;
      let deleted = 0;
      const paths: string[] = [];
      for (const line of lines) {
        const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
        if (!match || match[1] === '-' || match[2] === '-') continue;
        const path = match[3] ?? '';
        if (
          /(^|\/)(?:dist|build)\//i.test(path) ||
          /(^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|Cargo\.lock|bun\.lockb?|Gemfile\.lock|poetry\.lock|Pipfile\.lock|composer\.lock)$/i.test(
            path,
          ) ||
          /\.min\.js$/i.test(path)
        )
          continue;
        added += Number(match[1]);
        deleted += Number(match[2]);
        paths.push(path);
      }
      return {
        hash,
        at,
        subject,
        parents: parents.trim() ? parents.trim().split(/\s+/).length : 0,
        added,
        deleted,
        paths,
      };
    });
}

export function maskMessage(message: string): string {
  return message
    .replace(
      /\b(?:sk-[\w-]+|gh[pousr]_[\w]+|github_pat_[\w]+|AKIA[\w]+)\b/gi,
      '***',
    )
    .replace(/\b[0-9a-f]{32,}\b/gi, '***')
    .replace(/\b[A-Za-z0-9+/=_-]{32,}\b/g, '***')
    .slice(0, 120);
}

function classify(commit: Commit): EventType {
  const prefix = /^(feat|fix|docs|test|refactor|chore)(?:\([^)]*\))?!?:/i
    .exec(commit.subject)?.[1]
    ?.toLowerCase();
  for (const type of eventTypes) if (type === prefix) return type;
  const message = commit.subject.toLowerCase();
  if (/bug|fix|버그|고침|수정/.test(message)) return 'fix';
  if (/feat|feature|기능/.test(message)) return 'feat';
  if (/refactor|리팩터|리팩토링/.test(message)) return 'refactor';
  if (
    /test|테스트/.test(message) ||
    commit.paths.some((path) =>
      /(^|[/.\-_])(test|tests|spec|__tests__)([/.\-_]|$)/i.test(path),
    )
  )
    return 'test';
  if (
    /docs?|문서/.test(message) ||
    commit.paths.some((path) => /\.md$/i.test(path))
  )
    return 'docs';
  if (/chore|잡일/.test(message)) return 'chore';
  return 'other';
}

export function toEvent(commit: Commit): VillageEvent {
  const message = maskMessage(commit.subject.replace(/ \(#\d+\)$/, ''));
  const tags: EventTag[] = [];
  const hour = Number(commit.at.slice(11, 13));
  const day = new Date(`${commit.at.slice(0, 10)}T00:00:00Z`).getUTCDay();
  if (commit.parents >= 2 || / \(#\d+\)$/.test(commit.subject))
    tags.push('merge');
  if (hour >= 2 && hour < 5) tags.push('night');
  if (day === 0 || day === 6) tags.push('weekend');
  if (commit.added + commit.deleted >= 1000) tags.push('big');
  const phrase = message
    .replace(/^[a-z]+(?:\([^)]*\))?!?:\s*/i, '')
    .trim()
    .replace(/\s+/g, ' ');
  const truncated = phrase.length > 16;
  const prefix = truncated ? phrase.slice(0, 16) : phrase;
  const boundary =
    truncated && !/\s/.test(phrase[16] ?? '') ? prefix.lastIndexOf(' ') : -1;
  const excerpt = (boundary > 0 ? prefix.slice(0, boundary) : prefix).trimEnd();
  const keyword =
    excerpt.replace(
      /(?<=[가-힣]{2})(?:에서|으로|의|을|를|이|가|은|는|에|로|와|과|도)$/,
      '',
    ) + (truncated ? '…' : '');
  return {
    id: commit.hash.slice(0, 7),
    at: commit.at,
    type: classify(commit),
    tags,
    message,
    keyword,
    added: commit.added,
    deleted: commit.deleted,
    files: commit.paths.length,
  };
}

export function summarize(
  name: string,
  commits: Commit[],
  now: Date,
  latestAt: string | null = commits[0]?.at ?? null,
): Island {
  const events = commits.map((commit) => toEvent(commit));
  const byType: Record<EventType, number> = {
    feat: 0,
    fix: 0,
    docs: 0,
    test: 0,
    refactor: 0,
    chore: 0,
    other: 0,
  };
  for (const event of events) byType[event.type]++;
  const days = [...new Set(commits.map((commit) => commit.at.slice(0, 10)))]
    .sort()
    .reverse();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dateValue = (day: string) => Date.parse(`${day}T00:00:00Z`);
  const idleDays = latestAt
    ? Math.max(
        0,
        Math.floor((today - dateValue(latestAt.slice(0, 10))) / 86400000),
      )
    : null;
  let streak = 0;
  if (
    idleDays !== null &&
    idleDays <= 1 &&
    days[0] &&
    days[0] === latestAt?.slice(0, 10)
  ) {
    const latest = dateValue(days[0]);
    for (const [index, day] of days.entries()) {
      if (latest - dateValue(day) !== index * 86400000) break;
      streak++;
    }
  }
  return { name, commits: commits.length, byType, streak, idleDays, events };
}
