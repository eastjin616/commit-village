import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd9ed);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
);
camera.position.set(7, 7, 9);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const ground = new THREE.Mesh(
  new THREE.CylinderGeometry(4, 4, 0.3, 64),
  new THREE.MeshStandardMaterial({ color: 0x71b86c }),
);
scene.add(ground);

scene.add(new THREE.HemisphereLight(0xffffff, 0x58795b, 1.5));
const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(5, 10, 7);
scene.add(sunlight);

function render(): void {
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  render();
});

render();
