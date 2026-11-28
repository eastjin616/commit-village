import { describe, expect, it } from 'vitest';
import { parseGitLog, toEvent, summarize, maskMessage } from './events';

const sample =
  '\x1eabcdef1234567890\x1f2026-11-21T02:00:00+09:00\x1ffix(auth): 버그 고침\x1faa bb\n12\t3\tsrc/app.ts\n-\t-\timage.png\n';

describe('git log 변환', () => {
  it('머지와 바이너리 numstat, 한글 제목을 파싱한다', () => {
    expect(parseGitLog(sample)).toEqual([
      {
        hash: 'abcdef1234567890',
        at: '2026-11-21T02:00:00+09:00',
        subject: 'fix(auth): 버그 고침',
        parents: 2,
        added: 12,
        deleted: 3,
        paths: ['src/app.ts'],
      },
    ]);
  });
  it('생성 파일과 바이너리를 변경량과 파일 수에서 제외한다', () => {
    const log = `\x1ehash\x1f2026-11-21T12:00:00+09:00\x1ffeat: 기능\x1fparent\n10\t5\tsrc/app.ts\n2000\t0\tpackage-lock.json\n1000\t0\tnested/yarn.lock\n1000\t0\tpnpm-lock.yaml\n1000\t0\tCargo.lock\n1000\t0\tdist/app.js\n1000\t0\tx/build/app.js\n1000\t0\tapp.min.js\n-\t-\timage.png\n`;
    expect(toEvent(parseGitLog(log)[0]!)).toMatchObject({
      added: 10,
      deleted: 5,
      files: 1,
      tags: ['weekend'],
    });
  });
  it('squash PR 번호를 merge 태그로 인식하고 메시지에서 제거한다', () => {
    const event = toEvent({
      ...parseGitLog(sample)[0]!,
      parents: 1,
      subject: 'feat: 기능 추가 (#42)',
    });
    expect(event.tags).toContain('merge');
    expect(event.message).toBe('feat: 기능 추가');
  });
  it.each([
    [
      'feat(game): 문 두드린 뒤 귀가할 때 문워크 대신 걷기 (#31)',
      '문 두드린 뒤 귀가할 때…',
    ],
    ['fix: 로그인 토큰 만료 처리', '로그인 토큰 만료 처리'],
    ['docs: README 설치 가이드', 'README 설치 가이드'],
    ['feat: add Vite support', 'add Vite support'],
    ['fix: 긴단어가있는제목을 개선', '긴단어가있는제목을 개선'],
    ['feat: abcdefghijklmnopqrstuvwxyz', 'abcdefghijklmnop…'],
    ['feat: 마을의 나무를', '마을의 나무'],
    ['feat: ', ''],
  ])('제목 %s에서 키워드를 추출한다', (subject, keyword) => {
    expect(toEvent({ ...parseGitLog(sample)[0]!, subject }).keyword).toBe(
      keyword,
    );
  });
  it('태그 경계와 커밋 유형을 분류한다', () => {
    const commit = parseGitLog(sample)[0]!;
    expect(toEvent({ ...commit, added: 997 })).toMatchObject({
      type: 'fix',
      tags: ['merge', 'night', 'weekend', 'big'],
      keyword: '버그 고침',
    });
    expect(
      toEvent({ ...commit, at: '2026-11-23T05:00:00+09:00', parents: 1 }),
    ).toMatchObject({ tags: [] });
    expect(
      toEvent({ ...commit, subject: 'update', paths: ['README.md'] }).type,
    ).toBe('docs');
    expect(
      toEvent({ ...commit, subject: 'update', paths: ['src/app.test.ts'] })
        .type,
    ).toBe('test');
  });
  it('메시지와 키워드에서 비밀을 가리고 길이를 제한한다', () => {
    const secret = 'ghp_' + 'a'.repeat(40);
    expect(maskMessage(`fix: ${secret} ${'b'.repeat(150)}`)).not.toContain(
      secret,
    );
    expect(maskMessage('x'.repeat(150)).length).toBeLessThanOrEqual(120);
    expect(
      toEvent({ ...parseGitLog(sample)[0]!, subject: `fix: ${secret}` })
        .keyword,
    ).not.toContain(secret);
  });
  it('날짜별 연속 활동과 마지막 활동 경과일을 집계한다', () => {
    const commit = parseGitLog(sample)[0]!;
    const island = summarize(
      'island',
      [commit, { ...commit, at: '2026-11-20T12:00:00+09:00' }],
      new Date('2026-11-21T12:00:00+09:00'),
    );
    expect(island).toMatchObject({
      commits: 2,
      streak: 2,
      idleDays: 0,
      byType: { fix: 2 },
    });
  });
});
