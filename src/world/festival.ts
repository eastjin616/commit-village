import * as THREE from 'three';
import { safeText } from '../game/dialogue';

export function createFestivalVisual(
  scene: THREE.Scene,
  reduced: () => boolean,
) {
  const group = new THREE.Group();
  group.position.set(6, 0, 5);
  group.visible = false;
  scene.add(group);
  const poleMat = new THREE.MeshLambertMaterial({ color: '#98765b' });
  const colors = ['#F7A8B8', '#FFE38A', '#9CC8F0', '#C6E6A4'];
  for (const x of [-2.6, 2.6]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8),
      poleMat,
    );
    pole.position.set(x, 1.8, 0);
    group.add(pole);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8),
      new THREE.MeshStandardMaterial({
        color: '#FFE38A',
        emissive: '#FFD36B',
        emissiveIntensity: 0,
      }),
    );
    lantern.position.set(x, 2.7, 0);
    group.add(lantern);
    lantern.userData.lantern = true;
    const glow = new THREE.PointLight('#FFD36B', 0, 4);
    glow.position.copy(lantern.position);
    glow.userData.lanternGlow = true;
    group.add(glow);
  }
  const cord = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.025, 6, 48),
    new THREE.MeshLambertMaterial({ color: '#98765b' }),
  );
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 2.65;
  group.add(cord);
  for (let i = 0; i < 16; i++) {
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.35, 3),
      new THREE.MeshLambertMaterial({ color: colors[i % colors.length] }),
    );
    const angle = (i / 16) * Math.PI * 2;
    flag.position.set(Math.cos(angle) * 2.45, 2.55, Math.sin(angle) * 2.45);
    flag.rotation.z = Math.PI;
    group.add(flag);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.8),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      transparent: true,
      toneMapped: false,
    }),
  );
  banner.position.set(0, 3.15, 0);
  group.add(banner);
  const particles = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 0.18),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    160,
  );
  for (let i = 0; i < 160; i++)
    particles.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  group.add(particles);
  const matrix = new THREE.Object3D();
  return {
    show(keyword: string) {
      if (context) {
        context.fillStyle = '#FFF8EC';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.strokeStyle = '#2E2A26';
        context.lineWidth = 10;
        context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
        context.fillStyle = '#2E2A26';
        context.font = 'bold 72px sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(
          `${safeText(keyword).slice(0, 20) || '머지'} 축제!`,
          512,
          96,
          980,
        );
        texture.needsUpdate = true;
      }
      group.visible = true;
    },
    hide() {
      group.visible = false;
    },
    update(seconds: number, night: boolean) {
      if (!group.visible) return;
      group.children.forEach((child) => {
        if (child instanceof THREE.PointLight && child.userData.lanternGlow)
          child.intensity = night ? 1.2 : 0;
        if (
          child instanceof THREE.Mesh &&
          child.userData.lantern &&
          child.material instanceof THREE.MeshStandardMaterial
        )
          child.material.emissiveIntensity = night ? 1.5 : 0;
      });
      particles.count = reduced() ? 8 : 160;
      for (let i = 0; i < particles.count; i++) {
        const angle = i * 2.4;
        const radius = 0.5 + (i % 13) * 0.19;
        matrix.position.set(
          Math.cos(angle) * radius,
          0.4 + ((i * 0.37 + seconds * 0.7) % 4),
          Math.sin(angle) * radius,
        );
        matrix.rotation.set(angle, seconds + i, angle);
        matrix.updateMatrix();
        particles.setMatrixAt(i, matrix.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
    },
  };
}
