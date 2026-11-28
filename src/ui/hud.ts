import type { TimeOfDay } from '../world/timeOfDay';
import { themes } from '../world/timeOfDay';
import './style.css';
export function createHud(onTime: () => void, island: string, sample: boolean) {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.className = 'panel';
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = island + (sample ? ' · 예시 데이터' : '');
  const resource = document.createElement('span');
  resource.className = 'date';
  const clock = document.createElement('span');
  clock.className = 'date';
  hud.append(name, clock, resource);
  const button = document.createElement('button');
  button.className = 'btn';
  button.type = 'button';
  button.textContent = '시간 바꾸기';
  button.addEventListener('click', onTime);
  const hint = document.createElement('div');
  hint.id = 'hint';
  hint.className = 'panel';
  const hintText =
    'WASD·방향키로 걷기 · 땅을 클릭해 이동 · E / 탭으로 대화 · 스페이스로 점프 · T로 시간 바꾸기';
  hint.textContent = hintText;
  document.body.append(hud, button, hint);
  return {
    setIslandShortcutVisible(visible: boolean) {
      hint.textContent = hintText + (visible ? ' · 1~9 섬 이동' : '');
    },
    setHintHidden(hidden: boolean) {
      hint.hidden = hidden;
    },
    setIsland(island: string) {
      name.textContent = island + (sample ? ' · 예시 데이터' : '');
    },
    setTime(time: TimeOfDay) {
      clock.textContent = themes[time].label;
    },
    setResources(wood: number, stone: number, books: number) {
      resource.textContent = `목재 ${wood} · 돌 ${stone} · 책 ${books}`;
    },
  };
}
