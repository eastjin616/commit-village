import type { TimeMode, TimeOfDay } from '../world/timeOfDay';
import { themes } from '../world/timeOfDay';
import './style.css';
const HINT_KEY = 'commit-village-hint-collapsed';
export function createHud(onTime: () => void, island: string, sample: boolean) {
  const suffix =
    import.meta.env.VITE_WEB_DEMO === '1'
      ? ' · 데모'
      : sample
        ? ' · 예시 데이터'
        : '';
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.className = 'panel';
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = island + suffix;
  const resource = document.createElement('span');
  resource.className = 'date';
  const clock = document.createElement('span');
  clock.className = 'date';
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('width', '20');
  icon.setAttribute('height', '20');
  icon.setAttribute('aria-hidden', 'true');
  clock.append(icon);
  const clockText = document.createElement('span');
  clock.append(clockText);
  const emptyHint = document.createElement('span');
  emptyHint.className = 'date';
  emptyHint.hidden = true;
  hud.append(name, clock, resource, emptyHint);
  const button = document.createElement('button');
  button.className = 'btn';
  button.type = 'button';
  button.textContent = '시간 바꾸기';
  button.addEventListener('click', onTime);
  const hint = document.createElement('div');
  hint.id = 'hint';
  hint.className = 'panel';
  const hintText =
    'WASD·방향키로 걷기 · 땅을 클릭해 이동 · E / 탭으로 대화 · 스페이스로 점프 · T로 시간 바꾸기 · 핀치/휠로 확대 · H로 접기';
  const hintBody = document.createElement('span');
  hintBody.className = 'hint-text';
  hintBody.textContent = hintText;
  // 조작 안내는 접어 둘 수 있고, 접은 상태를 기억한다.
  const hintToggle = document.createElement('button');
  hintToggle.type = 'button';
  hintToggle.className = 'hint-toggle';
  let collapsed = false;
  try {
    collapsed = localStorage.getItem(HINT_KEY) === '1';
  } catch {
    /* 저장소를 쓸 수 없으면 펼친 채로 둔다. */
  }
  const renderHint = () => {
    hint.classList.toggle('collapsed', collapsed);
    hintBody.hidden = collapsed;
    hintToggle.textContent = collapsed ? '조작법 · H' : '접기';
    hintToggle.setAttribute('aria-expanded', String(!collapsed));
    hintToggle.setAttribute(
      'aria-label',
      collapsed ? '조작 안내 펼치기' : '조작 안내 접기',
    );
  };
  const toggleHint = () => {
    collapsed = !collapsed;
    try {
      localStorage.setItem(HINT_KEY, collapsed ? '1' : '0');
    } catch {
      /* 저장 실패는 무시한다. */
    }
    renderHint();
  };
  hintToggle.addEventListener('click', () => {
    toggleHint();
    hintToggle.blur();
  });
  hint.append(hintBody, hintToggle);
  renderHint();
  document.body.append(hud, button, hint);
  return {
    setEmptyHint(text: string | null) {
      emptyHint.textContent = text ?? '';
      emptyHint.hidden = text === null;
    },
    setIslandShortcutVisible(visible: boolean) {
      hintBody.textContent = hintText.replace(
        ' · H로 접기',
        (visible ? ' · 1~9 섬 이동' : '') + ' · H로 접기',
      );
    },
    toggleHint,
    setHintHidden(hidden: boolean) {
      hint.hidden = hidden;
    },
    setIsland(island: string) {
      name.textContent = island + suffix;
    },
    setTime(time: TimeOfDay, mode: TimeMode, date: Date, night: boolean) {
      const shape = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'path',
      );
      shape.setAttribute(
        'd',
        night
          ? 'M19 15A8 8 0 0 1 9 4a8 8 0 1 0 10 11Z'
          : 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
      );
      shape.setAttribute('fill', night ? '#AFC2FF' : '#F3C66D');
      shape.setAttribute('stroke', '#2E2A26');
      shape.setAttribute('stroke-width', '2');
      icon.replaceChildren(shape);
      const formatted = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(date);
      clockText.textContent =
        mode === 'auto'
          ? `${themes[time].label} · ${formatted}`
          : `${themes[time].label} (고정)`;
      button.textContent = `시간 · ${mode === 'auto' ? '자동' : themes[mode].label + ' 고정'}`;
    },
    setResources(wood: number, stone: number, books: number) {
      resource.textContent = `목재 ${wood} · 돌 ${stone} · 책 ${books}`;
    },
  };
}
