import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { summarize, type Commit } from '../core/events';
import type { VillageEvents } from '../src/shared/events';

export function createDemoEvents(now: Date): VillageEvents {
  // 섬마다 성격이 다르게: 기능을 쌓는 앱, 글을 쓰는 블로그, 손보기만 하는 설정 저장소.
  const plans: { name: string; messages: string[] }[] = [
    {
      name: '할일-앱',
      messages: [
        'feat: 반복 할 일 추가',
        'fix: 마감일 정렬 오류 고치기',
        'feat: 즐겨찾기 추가 (#12)',
        'test: 반복 규칙 확인',
        'feat: 검색 기능 추가',
        'refactor: 목록 상태 정리',
        'fix: 빈 화면 문제 해결',
        'feat: 다크 모드 추가 (#15)',
        'docs: 단축키 안내 추가',
        'test: 알림 시간 확인',
        'feat: 태그 색상 고르기',
        'fix: 체크 표시 깜빡임 수정',
        'chore: 의존성 정리',
        'feat: 끌어서 순서 바꾸기',
        'refactor: 저장 로직 나누기',
        'test: 목록 순서 확인',
        'feat: 오늘 할 일 요약 (#18)',
        'fix: 시간대 계산 수정',
        'docs: 시작 안내 보완',
        'feat: 완료 기록 보기',
        'chore: 빌드 설정 정돈',
        'fix: 긴 제목 줄바꿈 수정',
      ],
    },
    {
      name: '작은-블로그',
      messages: [
        'docs: 가을 산책 글 추가',
        'docs: 첫 화면 소개 다듬기',
        'feat: 글 목록 태그 추가',
        'docs: 커피 내리는 법 글 추가',
        'fix: 이미지 크기 수정',
        'docs: 오타 고치기',
        'docs: 읽은 책 정리 글 추가',
        'feat: 다음 글 링크 추가',
        'docs: 소개 페이지 갱신',
        'chore: 글꼴 파일 정리',
        'docs: 겨울 준비 글 추가',
        'test: 글 목록 생성 확인',
        'docs: 사진 설명 보완',
      ],
    },
    {
      name: '도트파일',
      messages: [
        'chore: 터미널 색상 바꾸기',
        'refactor: 셸 설정 파일 나누기',
        'chore: 단축 명령 추가',
        'fix: 경로 설정 오류 고치기',
        'refactor: 편집기 설정 정리',
        'chore: 안 쓰는 설정 지우기',
        'docs: 설치 순서 적기',
        'chore: 글꼴 크기 조정',
      ],
    },
  ];
  let seed = 616;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed;
  };
  const midnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const islands = plans.map(({ name, messages }, index) => {
    // 최근 1~3일은 세 섬이 함께 커밋해 다리가 생기고, 나머지 날짜는 섬마다 다르다.
    const days = [
      1,
      2,
      3,
      ...([
        [4, 5, 6, 8, 10, 12],
        [5, 7, 9],
        [6, 11],
      ][index] ?? []),
    ];
    const commits: Commit[] = messages
      .map((subject, i) => {
        const day = days[i % days.length] ?? 1;
        const hour = i === 0 ? 3 : 8 + (random() % 13);
        const at = new Date(
          midnight - day * 86400000 + hour * 3600000 + (random() % 60) * 60000,
        ).toISOString();
        return {
          hash: (index * 100 + i + 1).toString(16).padStart(7, '0'),
          at,
          subject,
          parents: 1,
          added: i === 1 ? 1100 : 1 + (random() % 100),
          deleted: random() % 30,
          paths: [
            subject.startsWith('docs') ? 'posts/note.md' : 'src/example.ts',
          ],
        };
      })
      .sort((a, b) => b.at.localeCompare(a.at));
    return summarize(name, commits, now);
  });
  return { version: 1, generatedAt: now.toISOString(), islands };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const output = process.argv[2];
  if (!output) throw new Error('출력 경로를 지정하세요.');
  writeFileSync(
    output,
    JSON.stringify(createDemoEvents(new Date()), null, 2) + '\n',
  );
}
