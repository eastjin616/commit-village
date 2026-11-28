import {
  available,
  decorationDefinitions,
  landmarkDefinitions,
  unlockReason,
  type Construction,
  type Landmark,
  type DecorationKind,
} from '../game/construction/construction';
import type { Resources } from '../game/resources';
import { missingResources } from './construction-format';
export function createConstructionPanel(
  getState: () => Construction,
  getBonus: () => number,
  onBuild: (id: Landmark) => void,
  onPlace: (id: DecorationKind) => void,
  onVisibility: (open: boolean) => void = () => {},
  loadThumbnails: () => Promise<Map<string, string>> = async () => new Map(),
) {
  const panel = document.createElement('section');
  panel.className = 'panel build-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', '건설');
  const tabs = document.createElement('div');
  tabs.className = 'build-tabs';
  const list = document.createElement('div');
  list.className = 'build-list';
  let tab: 'landmarks' | 'decorations' = 'landmarks';
  let thumbnails = new Map<string, string>();
  let thumbnailRequest: Promise<void> | undefined;
  const button = (label: string, action: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = label;
    b.onclick = action;
    return b;
  };
  const render = () => {
    tabs.replaceChildren(
      button('랜드마크', () => {
        tab = 'landmarks';
        render();
      }),
      button('장식', () => {
        tab = 'decorations';
        render();
      }),
      button('닫기', () => {
        close();
      }),
    );
    list.replaceChildren();
    const state = getState();
    const balance = available(state, getBonus());
    const card = (
      id: string,
      name: string,
      cost: Resources,
      reason: string | null,
      action: () => void,
      label: string,
      status?: string,
    ) => {
      const el = document.createElement('article');
      el.className = 'build-card';
      const preview = document.createElement('div');
      preview.className = 'build-preview';
      if (reason) preview.classList.add('locked');
      const image = thumbnails.get(id);
      if (image) {
        const img = document.createElement('img');
        img.src = image;
        img.alt = '';
        preview.append(img);
      } else preview.textContent = name[0] ?? '';
      const info = document.createElement('div');
      info.className = 'build-info';
      const title = document.createElement('strong');
      title.textContent = name;
      const chips = document.createElement('div');
      chips.className = 'build-chips';
      for (const [key, resourceName] of [
        ['wood', '목재'],
        ['stone', '돌'],
        ['books', '책'],
      ] as const) {
        if (!cost[key]) continue;
        const chip = document.createElement('span');
        chip.className = 'build-chip';
        if (balance[key] < cost[key]) chip.classList.add('missing');
        chip.textContent = `${resourceName} ${balance[key]}/${cost[key]}`;
        chips.append(chip);
      }
      info.append(title, chips);
      if (reason || status) {
        const badge = document.createElement('span');
        badge.className = 'build-status';
        if (reason) {
          const icon = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'svg',
          );
          icon.setAttribute('viewBox', '0 0 16 16');
          icon.setAttribute('aria-hidden', 'true');
          const path = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'path',
          );
          path.setAttribute('d', 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v7h-9z');
          icon.append(path);
          badge.append(icon, document.createTextNode(reason));
        } else badge.textContent = status ?? '';
        info.append(badge);
      }
      el.append(preview, info);
      if (!status) {
        const b = button(label, action);
        b.disabled = !!reason || !!missingResources(cost, balance);
        el.append(b);
      }
      list.append(el);
    };
    if (tab === 'landmarks')
      for (const id of Object.keys(landmarkDefinitions) as Landmark[]) {
        const def = landmarkDefinitions[id];
        const status = state.landmarks[id];
        const reason =
          status.kind === 'absent' ? unlockReason(state, id) : null;
        const statusText =
          status.kind === 'complete'
            ? '완성'
            : status.kind === 'building'
              ? `커밋 ${status.remaining}개 더 들어오면 완성`
              : undefined;
        card(
          id,
          def.name,
          def.cost,
          reason,
          () => {
            onBuild(id);
            render();
          },
          '짓기',
          statusText,
        );
      }
    else
      for (const id of Object.keys(decorationDefinitions) as DecorationKind[]) {
        const def = decorationDefinitions[id];
        const reason =
          def.requires && state.landmarks[def.requires].kind !== 'complete'
            ? `${landmarkDefinitions[def.requires].name} 완성 필요`
            : null;
        card(
          id,
          def.name,
          def.cost,
          reason,
          () => {
            close();
            onPlace(id);
          },
          '놓기',
        );
      }
  };
  function close() {
    if (!panel.hidden) {
      panel.hidden = true;
      onVisibility(false);
    }
  }
  panel.append(tabs, list);
  document.body.append(panel);
  return {
    open(initialTab?: 'landmarks' | 'decorations') {
      if (initialTab) tab = initialTab;
      thumbnailRequest ??= loadThumbnails()
        .then((images) => {
          thumbnails = images;
          if (!panel.hidden) render();
        })
        .catch(() => {});
      render();
      if (panel.hidden) {
        panel.hidden = false;
        onVisibility(true);
      }
    },
    close,
    isOpen: () => !panel.hidden,
    refresh: render,
  };
}
