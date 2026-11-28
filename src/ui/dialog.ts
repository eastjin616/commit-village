import type { VillageEvent } from '../shared/events';
import {
  dialogue,
  festivalDialogue,
  idleDialogue,
  safeText,
  sleepyDialogue,
  type Personality,
} from '../game/dialogue';
export function formatDialogTime(date: Date, now: Date): string {
  const day = (value: Date) =>
    Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  const elapsed = (day(now) - day(date)) / 86400000;
  if (elapsed === 0 || elapsed === 1) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${elapsed === 0 ? '오늘' : '어제'} ${hours}:${minutes}`;
  }
  if (elapsed >= 2 && elapsed < 7) return `${elapsed}일 전`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}
export function createDialog(
  island: string,
  onRead: (id: string) => void,
  onSpeak: (voice: Personality, length: number) => void = () => {},
) {
  const box = document.createElement('div');
  box.id = 'dialog';
  box.className = 'panel';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-live', 'polite');
  document.body.append(box);
  let currentIsland = island;
  let items: VillageEvent[] = [];
  let index = 0;
  let owlLines: string[] = [];
  let name = '';
  let personality: Personality = 'chatty';
  let idle = 0;
  let sleepy = false;
  let special: 'festival' | 'missing-plaza' | null = null;
  function show() {
    box.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = name;
    const text = document.createElement('p');
    const event = items[index];
    text.textContent = owlLines.length
      ? (owlLines[index] ?? '')
      : special
        ? festivalDialogue(personality, special)
        : event
          ? dialogue(personality, event)
          : idle
            ? idleDialogue(personality, idle)
            : '아직 못 들었어. 새로운 소식이 오면 알려줄게.';
    if (sleepy && !owlLines.length)
      text.textContent = sleepyDialogue(personality, text.textContent);
    box.append(title, text);
    onSpeak(personality, text.textContent.length);
    if (event && !special && !owlLines.length) {
      onRead(event.id);
      const source = document.createElement('div');
      source.className = 'source';
      source.textContent = `${safeText(event.message)} · ${formatDialogTime(new Date(event.at), new Date())} · ${safeText(currentIsland)}`;
      box.append(source);
    }
    const next = document.createElement('small');
    next.textContent = 'E · 엔터 · 스페이스 · 탭으로 다음';
    box.append(next);
  }
  function close() {
    box.hidden = true;
  }
  function advance() {
    if (owlLines.length && index + 1 < owlLines.length) {
      index++;
      show();
    } else if (!owlLines.length && !special && index + 1 < items.length) {
      index++;
      show();
    } else close();
  }
  box.addEventListener('click', advance);
  return {
    open(
      who: string,
      voice: Personality,
      rumors: VillageEvent[],
      idleDays: number,
      kind: typeof special = null,
      asleep = false,
    ) {
      owlLines = [];
      sleepy = asleep;
      name = who;
      personality = voice;
      items = rumors;
      idle = idleDays;
      special = kind;
      index = 0;
      box.hidden = false;
      show();
    },
    openOwl(keyword: string) {
      sleepy = false;
      name = '부엉';
      personality = 'lazy';
      items = [];
      special = null;
      owlLines = [
        '또 밤샜어?',
        `‘${safeText(keyword).slice(0, 30)}’ 이야기 들었어.`,
        '나도 밤이 좋아. 그래도 자야 해',
      ];
      index = 0;
      box.hidden = false;
      show();
    },
    close,
    setIsland(value: string) {
      currentIsland = value;
    },
    advance,
    isOpen: () => !box.hidden,
  };
}
