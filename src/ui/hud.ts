import type { TimeOfDay } from '../world/timeOfDay';
import { themes } from '../world/timeOfDay';
import './style.css';
export function createHud(onTime: () => void) {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.className = 'panel';
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = '커밋 마을';
  const clock = document.createElement('span');
  clock.className = 'date';
  hud.append(name, clock);
  const button = document.createElement('button');
  button.className = 'btn';
  button.type = 'button';
  button.textContent = '시간 바꾸기';
  button.addEventListener('click', onTime);
  const hint = document.createElement('div');
  hint.id = 'hint';
  hint.className = 'panel';
  hint.textContent =
    'WASD·방향키로 걷기 · 땅을 클릭해 이동 · 스페이스로 점프 · T로 시간 바꾸기';
  document.body.append(hud, button, hint);
  return (time: TimeOfDay) => {
    clock.textContent = themes[time].label;
  };
}
