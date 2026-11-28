import type { Island } from '../shared/events';
import { safeText } from '../game/dialogue';

export function countRecentCommits(
  events: readonly { at: string }[],
  now: number,
): number {
  const cutoff = now - 30 * 24 * 60 * 60 * 1000;
  return events.filter(({ at }) => {
    const time = Date.parse(at);
    return time >= cutoff && time <= now;
  }).length;
}

export function movePickerIndex(
  index: number,
  count: number,
  key: string,
): number {
  if (!count) return 0;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowUp') return (index + count - 1) % count;
  return index;
}

export function canSwitchIsland(state: {
  placement: boolean;
  construction: boolean;
  dialog: boolean;
  recap: boolean;
  onboarding: boolean;
}): boolean {
  return !Object.values(state).some(Boolean);
}

export function createIslandPicker(
  onSelect: (island: Island) => void,
  onOpen: () => void,
  canOpen: () => boolean,
) {
  const root = document.createElement('div');
  root.className = 'island-picker';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'island-picker-button';
  button.setAttribute('aria-label', '섬 선택');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'island-picker-list';
  list.id = 'island-picker-list';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', '섬 목록');
  button.setAttribute('aria-controls', list.id);
  root.append(button, list);
  let islands: Island[] = [];
  let selected = '';
  let active = 0;
  let open = false;
  function render() {
    button.textContent = safeText(selected);
    button.title = safeText(selected);
    list.replaceChildren();
    islands.forEach((island, index) => {
      const option = document.createElement('div');
      option.className = 'island-picker-option';
      option.id = `island-picker-option-${index}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(island.name === selected));
      option.classList.toggle('active', index === active);
      option.title = safeText(island.name);
      const dot = document.createElement('span');
      dot.className = 'island-picker-dot';
      const name = document.createElement('span');
      name.className = 'island-picker-name';
      name.textContent = safeText(island.name);
      const count = document.createElement('span');
      count.className = 'island-picker-count';
      count.textContent = `커밋 ${countRecentCommits(island.events, Date.now())}`;
      option.append(dot, name, count);
      option.addEventListener('mouseenter', () => {
        if (active === index) return;
        active = index;
        render();
      });
      option.addEventListener('click', () => choose(index));
      list.append(option);
    });
    if (open && islands[active])
      button.setAttribute(
        'aria-activedescendant',
        `island-picker-option-${active}`,
      );
    else button.removeAttribute('aria-activedescendant');
  }
  function setOpen(value: boolean, focusGame = true) {
    if (value && !canOpen()) return;
    open = value;
    root.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    list.setAttribute('aria-hidden', String(!open));
    if (open) {
      active = Math.max(
        0,
        islands.findIndex((item) => item.name === selected),
      );
      onOpen();
    } else if (focusGame) document.body.focus({ preventScroll: true });
    render();
  }
  function choose(index: number) {
    const item = islands[index];
    if (item) onSelect(item);
    setOpen(false);
  }
  button.addEventListener('click', () => setOpen(!open));
  button.addEventListener('keydown', (event) => {
    if (!open) return;
    if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.code)) {
      event.preventDefault();
      active = movePickerIndex(active, islands.length, event.code);
      render();
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      choose(active);
    } else if (event.code === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
    event.stopPropagation();
  });
  document.addEventListener('pointerdown', (event) => {
    if (open && event.target instanceof Node && !root.contains(event.target))
      setOpen(false);
  });
  setOpen(false, false);
  return {
    element: root,
    setDisabled(disabled: boolean) {
      button.disabled = disabled;
      if (disabled && open) setOpen(false, false);
    },
    isOpen: () => open,
    contains: (target: EventTarget | null) =>
      target instanceof Node && root.contains(target),
    open: () => setOpen(true),
    update(items: Island[], current: string) {
      const activeName = islands[active]?.name;
      islands = items;
      selected = current;
      active = Math.max(
        0,
        islands.findIndex((item) => item.name === activeName),
      );
      root.hidden = items.length < 2;
      if (root.hidden && open) setOpen(false);
      else render();
    },
  };
}
