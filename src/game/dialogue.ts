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
const voices: Record<Personality, (subject: string) => string> = {
  chatty: (s) => `들었어? ${s}! 정말 궁금하지?`,
  careful: (s) => `${s}. 꼼꼼하게 살펴봐야겠어.`,
  lazy: (s) => `${s}. 느긋하게 구경하자.`,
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
  let subject = subjects[event.type];
  if (event.kind === 'bridge' && event.build)
    return voices[personality](
      `${safeText(event.build).slice(0, 30)}섬과 다리가 이어졌대`,
    );
  if (event.kind === 'build' && event.build)
    return voices[personality](`새 ${safeText(event.build)}이 완성됐대`);
  if (event.tags.includes('merge'))
    subject = '함께 만든 일을 합쳐서 축제가 열린대';
  else if (event.tags.includes('big'))
    subject = `땅이 흔들릴 만큼 ${event.added + event.deleted}줄이 움직였대`;
  else if (event.tags.includes('weekend'))
    subject = '주말에도 일했대. 푹 쉬어야 할 텐데';
  else if (event.tags.includes('night'))
    subject = '늦은 밤에도 불이 켜져 있었대';
  const seed = [...`${event.id}:${personality}`].reduce(
    (hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0,
    0,
  );
  const time = new Date(event.at).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const context = keyword
    ? [`‘${keyword}’ 소식이야. `, `‘${keyword}’에 관한 이야기야. `]
    : ['', '마을에 소식이 있어. '];
  const suffix = seed % 2 ? ` ${time}에 있었던 일이래.` : '';
  return voices[personality](
    `${context[seed % context.length]}${subject}${suffix}`,
  );
}
export function idleDialogue(personality: Personality, days: number): string {
  return voices[personality](`${days}일 동안 조용했어. 보고 싶었어`);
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
    chatty: '(하품) 이 시간에? 그래도 이야기할래! ',
    careful: '(하품) 무슨 일인지 차근차근 말해줄게. ',
    lazy: '(하품) 잠깐 졸고 있었어. ',
  };
  return greetings[personality] + line;
}
