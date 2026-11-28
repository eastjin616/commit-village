import * as THREE from 'three';
import { U } from '../world/bend';
import { overlapsFixedUi, type Rect } from './label-overlap';

export function residentLabel(name: string, unread: boolean, talking: boolean) {
  return `${unread && !talking ? '! ' : ''}${name}`;
}

export function homeLabel(name: string, unread: boolean): string {
  return unread ? `! ${name}` : `${name} · zZ`;
}

export function createLabels(camera: THREE.Camera) {
  const container = document.createElement('div');
  container.id = 'labels';
  container.setAttribute('aria-hidden', 'true');
  document.body.append(container);
  const position = new THREE.Vector3();
  const sizes = new WeakMap<Element, { width: number; height: number }>();
  const labelObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const size = entry.borderBoxSize[0];
      if (size && size.inlineSize > 0 && size.blockSize > 0) {
        sizes.set(entry.target, {
          width: size.inlineSize,
          height: size.blockSize,
        });
      }
    }
  });
  const fixedSelector =
    '#hud, #hint, #demo-card, #empty-island-card, #dialog, body > .btn, .build-panel, .build-guide, .decoration-menu, #prompt, #toast, .zoom-indicator';
  let fixedElements: Element[] = [];
  let fixedRects: Rect[] = [];
  function measureFixedUi() {
    fixedRects = fixedElements.map((element) =>
      element.getBoundingClientRect(),
    );
  }
  const fixedObserver = new ResizeObserver(measureFixedUi);
  function observeFixedUi() {
    fixedObserver.disconnect();
    fixedElements = Array.from(document.querySelectorAll(fixedSelector));
    for (const element of fixedElements) fixedObserver.observe(element);
    measureFixedUi();
  }
  new MutationObserver(observeFixedUi).observe(document.body, {
    childList: true,
  });
  window.addEventListener('resize', measureFixedUi);
  observeFixedUi();
  function create(text: string, place = false): HTMLDivElement {
    const el = document.createElement('div');
    el.className = place ? 'label place' : 'label';
    el.textContent = text;
    container.append(el);
    labelObserver.observe(el);
    return el;
  }
  function update(
    el: HTMLElement,
    world: THREE.Vector3,
    keepInView = false,
  ): void {
    position.copy(world).applyMatrix4(camera.matrixWorldInverse);
    const d = Math.max(0, -position.z - U.focus.value);
    position.y -= U.curve.value * d * d;
    if (position.z > -0.1) {
      el.style.display = 'none';
      return;
    }
    position.applyMatrix4(camera.projectionMatrix);
    el.style.display = '';
    const size = sizes.get(el);
    let x = (position.x * 0.5 + 0.5) * window.innerWidth;
    let y = (-position.y * 0.5 + 0.5) * window.innerHeight;
    if (keepInView) {
      const halfWidth = (size?.width ?? el.offsetWidth) / 2;
      x = Math.max(
        halfWidth + 4,
        Math.min(window.innerWidth - halfWidth - 4, x),
      );
      y = Math.max(
        (size?.height ?? el.offsetHeight) + 4,
        Math.min(window.innerHeight - 4, y),
      );
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.opacity =
      size &&
      overlapsFixedUi(
        {
          left: x - size.width / 2,
          right: x + size.width / 2,
          top: y - size.height,
          bottom: y,
        },
        fixedRects,
      )
        ? '0.25'
        : '';
  }
  return { create, update };
}
