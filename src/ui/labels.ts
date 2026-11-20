import * as THREE from 'three';
import { U } from '../world/bend';

export function residentLabel(name: string, unread: boolean, talking: boolean) {
  return `${unread && !talking ? '! ' : ''}${name}`;
}

export function createLabels(camera: THREE.Camera) {
  const container = document.createElement('div');
  container.id = 'labels';
  container.setAttribute('aria-hidden', 'true');
  document.body.append(container);
  const position = new THREE.Vector3();
  function create(text: string, place = false): HTMLDivElement {
    const el = document.createElement('div');
    el.className = place ? 'label place' : 'label';
    el.textContent = text;
    container.append(el);
    return el;
  }
  function update(el: HTMLElement, world: THREE.Vector3): void {
    position.copy(world).applyMatrix4(camera.matrixWorldInverse);
    const d = Math.max(0, -position.z - U.focus.value);
    position.y -= U.curve.value * d * d;
    if (position.z > -0.1) {
      el.style.display = 'none';
      return;
    }
    position.applyMatrix4(camera.projectionMatrix);
    el.style.display = '';
    el.style.left = `${(position.x * 0.5 + 0.5) * window.innerWidth}px`;
    el.style.top = `${(-position.y * 0.5 + 0.5) * window.innerHeight}px`;
  }
  return { create, update };
}
