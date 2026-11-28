import type { Island } from '../shared/events';
import { safeText } from '../game/dialogue';
import { recentEvents } from '../game/recap';
const titles = {
  feat: '새로운 것이 생겼어',
  fix: '벌레가 나타났어',
  docs: '책이 늘었어',
  test: '등대가 밝아졌어',
  refactor: '마을을 정리했어',
  chore: '마을을 돌봤어',
  other: '새로운 소식이 있어',
};
export function createRecap(
  island: Island,
  lastVisitAt: string | null,
  now: string,
  skip: boolean,
) {
  const overlay = document.createElement('div');
  overlay.id = 'recap';
  const card = document.createElement('div');
  card.className = 'panel recap-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  const eyebrow = document.createElement('small');
  eyebrow.textContent = `${safeText(island.name)} · 마을 요약`;
  const heading = document.createElement('h1');
  heading.textContent = lastVisitAt
    ? '지난번에 다녀간 뒤로…'
    : '최근 하루 동안…';
  const list = document.createElement('ul');
  const recent = recentEvents(island.events, lastVisitAt, now);
  const groups = new Map<string, typeof recent>();
  for (const event of recent.filter((event) => event.kind !== 'bridge'))
    groups.set(event.type, [...(groups.get(event.type) ?? []), event]);
  for (const events of [...groups.values()].slice(0, 4)) {
    const event = events[0];
    if (!event) continue;
    const item = document.createElement('li');
    const title = document.createElement('b');
    title.textContent = `${titles[event.type]} · ${events.length}건`;
    const message = document.createElement('span');
    message.textContent = safeText(event.message);
    item.append(title, message);
    list.append(item);
  }
  for (const event of recent.filter((event) => event.kind === 'bridge')) {
    const item = document.createElement('li');
    item.textContent = `다리가 이어졌어 · ${safeText(event.build ?? '').slice(0, 30)}섬`;
    list.append(item);
  }
  if (!recent.length) {
    const item = document.createElement('li');
    item.textContent = '그동안 조용했어. 앞으로 어떤 이야기가 생길까?';
    list.append(item);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'recap-button';
  button.textContent = '마을 둘러보기';
  button.addEventListener('click', () => {
    overlay.hidden = true;
  });
  card.append(eyebrow, heading, list, button);
  overlay.append(card);
  document.body.append(overlay);
  overlay.hidden = skip;
  return {
    isOpen: () => !overlay.hidden,
    hide: () => {
      overlay.hidden = true;
    },
    remove: () => overlay.remove(),
  };
}
