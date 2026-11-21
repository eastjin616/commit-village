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
import { missingResources, resourceLines } from './construction-format';
export function createConstructionPanel(
  getState: () => Construction,
  getBonus: () => number,
  onBuild: (id: Landmark) => void,
  onPlace: (id: DecorationKind) => void,
  onVisibility: (open: boolean) => void = () => {},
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
      name: string,
      cost: Resources,
      reason: string | null,
      action: () => void,
      label: string,
      status?: string,
    ) => {
      const el = document.createElement('article');
      el.className = 'build-card';
      const title = document.createElement('strong');
      title.textContent = name;
      const detail = document.createElement('p');
      const lines = resourceLines(cost, balance);
      const missing = status ? null : missingResources(cost, balance);
      detail.textContent = [
        `비용 ${lines.cost}`,
        `보유 ${lines.balance}`,
        reason,
        missing,
      ]
        .filter(Boolean)
        .join('\n');
      el.append(title, detail);
      if (status) {
        const badge = document.createElement('span');
        badge.className = 'build-status';
        badge.textContent = status;
        el.append(badge);
      } else {
        const b = button(label, action);
        b.disabled = !!reason || !!missing;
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
    open() {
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
