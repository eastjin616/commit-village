import * as THREE from 'three';
import {
  avatarKeys,
  avatarOptions,
  cycleOption,
  randomAvatar,
  type Avatar,
  type AvatarKey,
} from '../game/avatar';
import { createCharacters } from '../game/characters';
import { gameKey } from '../game/input';

const labels: Record<AvatarKey, string> = {
  skin: '피부톤',
  face: '얼굴',
  hair: '헤어',
  hairColor: '머리색',
  top: '상의',
  bottom: '하의',
  outfitColor: '옷 색',
  shoes: '신발',
  accessory: '액세서리',
};
export function moveAvatarRow(row: number, direction: number): number {
  return (row + direction + avatarKeys.length) % avatarKeys.length;
}
export function avatarRowLabel(avatar: Avatar, key: AvatarKey): string {
  return (
    avatarOptions[key].find((option) => option.id === avatar[key])?.name ?? ''
  );
}
export function openAvatarCreator(
  initial: Avatar,
  wardrobe: boolean,
): Promise<Avatar | null> {
  return new Promise((resolve) => {
    let avatar = { ...initial };
    let row = 0;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overlay = document.createElement('div');
    overlay.id = 'avatar-creator';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '캐릭터 만들기');
    const panel = document.createElement('div');
    panel.className = 'panel avatar-card';
    const title = document.createElement('h2');
    title.textContent = wardrobe ? '옷장' : '캐릭터 만들기';
    const content = document.createElement('div');
    content.className = 'avatar-content';
    const preview = document.createElement('div');
    preview.className = 'avatar-preview';
    const rows = document.createElement('div');
    rows.className = 'avatar-rows';
    const footer = document.createElement('div');
    footer.className = 'avatar-footer';
    const random = document.createElement('button');
    random.className = 'btn';
    random.textContent = '랜덤';
    const confirm = document.createElement('button');
    confirm.className = 'btn';
    confirm.textContent = wardrobe ? '확인' : '이 모습으로 시작';
    const cancel = document.createElement('button');
    cancel.className = 'btn';
    cancel.textContent = '취소';
    footer.append(random);
    if (wardrobe) footer.append(cancel);
    footer.append(confirm);
    content.append(preview, rows);
    panel.append(title, content, footer);
    overlay.append(panel);
    document.body.append(overlay);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa8b9a2, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 5, 5);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(2.1, 1.9, 2.8);
    camera.lookAt(0, 0.9, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(280, 280);
    const previewHint = document.createElement('p');
    previewHint.className = 'avatar-preview-hint';
    previewHint.textContent = '드래그해서 돌려보기';
    preview.append(renderer.domElement, previewHint);
    const mesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material | THREE.Material[],
      x = 0,
      y = 0,
      z = 0,
      parent?: THREE.Object3D,
    ) => {
      const item = new THREE.Mesh(geo, mat);
      item.position.set(x, y, z);
      parent?.add(item);
      return item;
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const characters = createCharacters(
      scene,
      mesh,
      (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts }),
      () => reduced.matches,
    );
    const person = characters.human(avatar);
    const front = previewFrontAngle(camera.position.x, camera.position.z);
    person.group.rotation.y = front;
    let frame = 0;
    let spin = 0;
    let dragging: { id: number; x: number } | null = null;
    const canvas = renderer.domElement;
    canvas.classList.add('avatar-canvas');
    canvas.title = '드래그해서 돌려보기 · 더블클릭하면 정면';
    canvas.addEventListener('pointerdown', (event) => {
      dragging = { id: event.pointerId, x: event.clientX };
      spin = 0;
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('dragging');
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      const dx = event.clientX - dragging.x;
      dragging.x = event.clientX;
      person.group.rotation.y = dragRotation(person.group.rotation.y, dx);
      spin = reduced.matches ? 0 : dx * DRAG_SPEED;
    });
    const release = (event: PointerEvent) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      dragging = null;
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('dblclick', () => {
      spin = 0;
      person.group.rotation.y = front;
    });
    function render() {
      if (!dragging && spin !== 0) {
        person.group.rotation.y += spin;
        spin = decaySpin(spin);
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    }
    render();
    function refresh() {
      characters.applyAvatar(person, avatar);
      rows.replaceChildren();
      avatarKeys.forEach((key, index) => {
        const line = document.createElement('div');
        line.className = 'avatar-row';
        line.dataset.selected = String(index === row);
        const label = document.createElement('span');
        label.textContent = labels[key];
        const choices = document.createElement('div');
        choices.className = 'avatar-choices';
        if (key === 'skin' || key === 'hairColor' || key === 'outfitColor') {
          for (const option of avatarOptions[key]) {
            const button = document.createElement('button');
            button.className = 'avatar-swatch';
            button.style.backgroundColor = option.color;
            button.setAttribute('aria-label', `${labels[key]}: ${option.name}`);
            button.setAttribute(
              'aria-pressed',
              String(avatar[key] === option.id),
            );
            button.addEventListener('click', () => {
              row = index;
              avatar = { ...avatar, [key]: option.id };
              refresh();
            });
            choices.append(button);
          }
        } else {
          const back = document.createElement('button');
          back.className = 'btn';
          back.textContent = '◀';
          back.setAttribute('aria-label', `${labels[key]} 이전`);
          const value = document.createElement('span');
          value.textContent = avatarRowLabel(avatar, key);
          const next = document.createElement('button');
          next.className = 'btn';
          next.textContent = '▶';
          next.setAttribute('aria-label', `${labels[key]} 다음`);
          back.addEventListener('click', () => {
            row = index;
            avatar = cycleOption(avatar, key, -1);
            refresh();
          });
          next.addEventListener('click', () => {
            row = index;
            avatar = cycleOption(avatar, key, 1);
            refresh();
          });
          choices.append(back, value, next);
        }
        line.append(label, choices);
        rows.append(line);
      });
    }
    function close(value: Avatar | null) {
      window.removeEventListener('keydown', onKey, true);
      cancelAnimationFrame(frame);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material])
            materials.add(material);
        }
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) {
        if (material instanceof THREE.MeshToonMaterial)
          material.gradientMap?.dispose();
        material.dispose();
      }
      renderer.dispose();
      overlay.remove();
      previousFocus?.focus();
      resolve(value);
    }
    function onKey(event: KeyboardEvent) {
      const key = gameKey(event);
      event.stopImmediatePropagation();
      if (key === 'tab') {
        const focusable = Array.from(
          overlay.querySelectorAll<HTMLButtonElement>('button'),
        );
        const current = focusable.findIndex(
          (button) => button === document.activeElement,
        );
        if (
          focusable.length &&
          (current < 0 ||
            (event.shiftKey && current === 0) ||
            (!event.shiftKey && current === focusable.length - 1))
        ) {
          event.preventDefault();
          (event.shiftKey ? focusable.at(-1) : focusable[0])?.focus();
        }
        return;
      }
      if (key === 'arrowup' || key === 'arrowdown') {
        event.preventDefault();
        row = moveAvatarRow(row, key === 'arrowup' ? -1 : 1);
        refresh();
      } else if (key === 'arrowleft' || key === 'arrowright') {
        event.preventDefault();
        const selected = avatarKeys[row];
        if (selected) {
          avatar = cycleOption(avatar, selected, key === 'arrowleft' ? -1 : 1);
          refresh();
        }
      } else if (key === 'escape' && wardrobe) {
        event.preventDefault();
        close(null);
      } else if (key === 'enter') {
        event.preventDefault();
        close(avatar);
      }
    }
    window.addEventListener('keydown', onKey, true);
    random.addEventListener('click', () => {
      avatar = randomAvatar();
      refresh();
    });
    confirm.addEventListener('click', () => close(avatar));
    cancel.addEventListener('click', () => close(null));
    refresh();
    confirm.focus();
  });
}

export const DRAG_SPEED = 0.012;
/** 미리보기 캐릭터가 카메라 정면을 보는 y 회전값. */
export function previewFrontAngle(cameraX: number, cameraZ: number): number {
  return Math.atan2(cameraX, cameraZ);
}
/** 가로로 끈 픽셀만큼 캐릭터를 돌린다. 오른쪽으로 끌면 오른쪽으로 돈다. */
export function dragRotation(current: number, dx: number): number {
  return current + dx * DRAG_SPEED;
}
/** 손을 놓은 뒤 남은 회전을 서서히 줄인다. */
export function decaySpin(spin: number): number {
  const next = spin * 0.92;
  return Math.abs(next) < 0.0005 ? 0 : next;
}
