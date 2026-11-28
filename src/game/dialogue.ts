import type { EventType, VillageEvent } from '../shared/events';
export type Personality = 'chatty' | 'careful' | 'lazy';
const subjects: Record<EventType, string> = {
  feat: '새로운 것이 생겼대',
  fix: '벌레를 고쳤대',
  docs: '책에 새로운 이야기를 적었대',
  test: '등대가 더 밝아졌대',
  refactor: '마을을 깔끔하게 정리했대',
  chore: '마을을 돌봤대',
  other: '새로운 일이 있었대',
};
export function joinSentences(...fragments: string[]): string {
  return fragments
    .map((fragment) =>
      fragment
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/([.!?])[.!?]+$/u, '$1'),
    )
    .filter(Boolean)
    .map((fragment) => (/[.!?…]$/u.test(fragment) ? fragment : `${fragment}.`))
    .join(' ');
}
export function naturalTime(date: Date): string {
  const hour = date.getHours();
  if (hour === 0) return '자정쯤';
  if (hour === 12) return '낮 12시쯤';
  const period =
    hour < 6 ? '새벽' : hour < 12 ? '아침' : hour < 18 ? '오후' : '밤';
  return `${period} ${hour % 12 || 12}시쯤`;
}
const voices: Record<Personality, (subject: string) => string> = {
  chatty: (s) => joinSentences('들었어?', s, '정말 궁금하지?'),
  careful: (s) => joinSentences(s, '꼼꼼하게 살펴봐야겠어.'),
  lazy: (s) => joinSentences(s, '느긋하게 구경하자.'),
};
export function safeText(value: string): string {
  return value
    .replace(/\b(?:sk|ghp|github_pat|gho|xox[baprs])[-_][\w-]+\b/gi, '[가림]')
    .replace(
      /\b(token|password|secret|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[가림]',
    )
    .replace(/\b[A-Za-z0-9+/=_-]{24,}\b/g, '[가림]')
    .slice(0, 100);
}
export function dialogue(
  personality: Personality,
  event: VillageEvent,
): string {
  const keyword = safeText(event.keyword.trim()).slice(0, 30);
  const subject = subjects[event.type];
  if ((event.kind === 'bridge' || event.kind === 'build') && event.build) {
    const subject =
      event.kind === 'bridge'
        ? `${safeText(event.build).slice(0, 30)}섬과 다리가 이어졌대`
        : `${safeText(event.build).slice(0, 30)} 건물이 완성됐대`;
    const lines: Record<Personality, string> = {
      chatty: `${subject}! 함께 보러 가자!`,
      careful: `${subject}. 한번 살펴봐야겠어.`,
      lazy: `${subject}. 천천히 구경하자.`,
    };
    return lines[personality];
  }
  let detail = '';
  if (event.tags.includes('big'))
    detail = `땅이 흔들릴 만큼 ${event.added + event.deleted}줄이 움직였대`;
  else if (event.tags.includes('merge'))
    detail = '모두 함께 합쳐서 축제 분위기래';
  else if (event.tags.includes('night'))
    detail = '늦은 밤에도 불이 켜져 있었대';
  else if (event.tags.includes('weekend')) detail = '주말에도 일했대';
  const seed = [...`${event.id}:${personality}`].reduce(
    (hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0,
    0,
  );
  const context = keyword
    ? [`‘${keyword}’ 소식이야.`, `‘${keyword}’에 관한 이야기야.`]
    : ['', '마을에 소식이 있어.'];
  const time = seed % 2 ? `${naturalTime(new Date(event.at))} ` : '';
  return voices[personality](
    joinSentences(
      context[seed % context.length] ?? '',
      `${time}${subject}`,
      detail,
    ),
  );
}
export function idleDuration(days: number): string {
  const count = Math.max(0, Math.floor(days));
  if (count >= 60) {
    const months = Math.floor(count / 30);
    return months === 2 ? '두 달' : `${months}개월`;
  }
  if (count >= 7) return `${Math.floor(count / 7)}주`;
  return `${count}일`;
}
export function idleDialogue(personality: Personality, days: number): string {
  const duration = idleDuration(days);
  const lines: Record<Personality, string> = {
    chatty: `${duration} 동안 조용했잖아! 보고 싶었어.`,
    careful: `${duration} 동안 조용했네. 잘 지냈어?`,
    lazy: `${duration}… 느긋하게 기다렸어.`,
  };
  return lines[personality];
}
export function festivalDialogue(
  personality: Personality,
  kind: 'festival' | 'missing-plaza',
): string {
  const lines: Record<Personality, Record<typeof kind, string>> = {
    chatty: {
      festival: '축제야! 모두 광장으로 모여!',
      'missing-plaza': '광장이 있으면 축제를 열 텐데!',
    },
    careful: {
      festival: '축제 준비가 잘 됐는지 살펴볼게.',
      'missing-plaza': '광장이 있으면 축제를 차근차근 준비할 텐데.',
    },
    lazy: {
      festival: '축제라니 좋아. 느긋하게 즐기자.',
      'missing-plaza': '광장이 있으면 축제를 열고 느긋하게 쉴 텐데.',
    },
  };
  return lines[personality][kind];
}

export function sleepyDialogue(personality: Personality, line: string): string {
  const greetings: Record<Personality, string> = {
    chatty: '(하품) ',
    careful: '(하품) ',
    lazy: '(하품) ',
  };
  return greetings[personality] + line;
}
