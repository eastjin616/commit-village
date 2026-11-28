import * as THREE from 'three';
import { decorationModel } from './decorations';
import {
  decorationDefinitions,
  landmarkDefinitions,
  type DecorationKind,
  type Landmark,
} from '../game/construction/construction';

type Point = { x: number; y: number; z: number };
export function thumbnailFrame(box: { min: Point; max: Point }, fov: number) {
  const target = {
    x: (box.min.x + box.max.x) / 2,
    y: (box.min.y + box.max.y) / 2,
    z: (box.min.z + box.max.z) / 2,
  };
  const direction = new THREE.Vector3(1, 0.75, 1).normalize();
  const right = new THREE.Vector3(direction.z, 0, -direction.x).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right);
  const scale = Math.tan((fov * Math.PI) / 360) * 0.85;
  let distance = 0.01;
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const corner = new THREE.Vector3(
          x - target.x,
          y - target.y,
          z - target.z,
        );
        distance = Math.max(
          distance,
          corner.dot(direction) +
            Math.max(Math.abs(corner.dot(right)), Math.abs(corner.dot(up))) /
              scale,
        );
      }
  return { target, distance };
}

export function visibleModelBounds(model: THREE.Object3D): THREE.Box3 {
  const bounds = new THREE.Box3();
  model.updateWorldMatrix(true, true);
  model.traverseVisible((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const materials = Array.isArray(node.material)
      ? node.material
      : [node.material];
    if (
      !materials.some(
        (material) =>
          material.visible &&
          material.side !== THREE.BackSide &&
          (!material.transparent || material.opacity >= 1),
      )
    )
      return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    if (node.geometry.boundingBox)
      bounds.union(
        node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld),
      );
  });
  return bounds;
}

export function createThumbnails(
  landmarkModel: (id: Landmark) => THREE.Object3D,
): Map<string, string> {
  const result = new Map<string, string>();
  let renderer: THREE.WebGLRenderer | undefined;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(144, 144);
    renderer.setClearColor(0, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9bd17a, 1.1));
    const light = new THREE.DirectionalLight(0xffffff, 1.7);
    light.position.set(-10, 20, 8);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
    const entries: [string, () => THREE.Object3D][] = [
      ...(Object.keys(landmarkDefinitions) as Landmark[]).map(
        (id): [string, () => THREE.Object3D] => [
          id,
          () => landmarkModel(id).clone(),
        ],
      ),
      ...(Object.keys(decorationDefinitions) as DecorationKind[]).map(
        (id): [string, () => THREE.Object3D] => [id, () => decorationModel(id)],
      ),
    ];
    for (const [id, make] of entries) {
      try {
        const model = make();
        model.position.set(0, 0, 0);
        model.visible = true;
        const materials: THREE.Material[] = [];
        model.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          const clone = (material: THREE.Material) => {
            const copy = material.clone();
            copy.onBeforeCompile = () => {};
            materials.push(copy);
            return copy;
          };
          node.material = Array.isArray(node.material)
            ? node.material.map(clone)
            : clone(node.material);
        });
        scene.add(model);
        const box = visibleModelBounds(model);
        if (box.isEmpty()) throw new Error('No visible model geometry');
        const frame = thumbnailFrame(box, camera.fov);
        const target = new THREE.Vector3(
          frame.target.x,
          frame.target.y,
          frame.target.z,
        );
        camera.position
          .copy(target)
          .add(
            new THREE.Vector3(1, 0.75, 1)
              .normalize()
              .multiplyScalar(frame.distance),
          );
        camera.lookAt(target);
        renderer.render(scene, camera);
        result.set(id, renderer.domElement.toDataURL());
        scene.remove(model);
        materials.forEach((material) => material.dispose());
      } catch {
        // Leave this item without an image so the panel can show its placeholder.
      }
    }
  } catch {
    // WebGL may be unavailable; the panel shows placeholders instead.
  } finally {
    renderer?.dispose();
  }
  return result;
}
