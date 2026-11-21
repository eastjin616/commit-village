import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bend } from './bend';

const spec = (file: string, width: number, height: number) => ({
  file: `${file}.gltf`,
  width,
  height,
});
export const MODEL_SPECS = {
  homeRed: spec('buildings/red/building_home_A_red', 2.8, 3.3),
  homeBlue: spec('buildings/blue/building_home_B_blue', 2.8, 3.3),
  homeGreen: spec('buildings/green/building_home_A_green', 2.8, 3.3),
  workshop: spec('buildings/red/building_blacksmith_red', 2.8, 2.7),
  lighthouse: spec('buildings/blue/building_tower_A_blue', 1.8, 4.1),
  library: spec('buildings/blue/building_tavern_blue', 3.8, 3.4),
  plaza: spec('buildings/blue/building_well_blue', 2.3, 2.5),
  scaffold: spec('buildings/neutral/building_scaffolding', 2.3, 2.3),
  fence: spec('buildings/neutral/fence_wood_straight', 0.9, 0.8),
  treeA: spec('decoration/nature/tree_single_A', 1.4, 2.9),
  treeB: spec('decoration/nature/tree_single_B', 1.4, 2.9),
  rockA: spec('decoration/nature/rock_single_A', 0.9, 0.7),
  rockB: spec('decoration/nature/rock_single_B', 0.9, 0.7),
};
type ModelKind = keyof typeof MODEL_SPECS;
const gradient = new THREE.DataTexture(
  new Uint8Array([70, 155, 255]),
  3,
  1,
  THREE.RedFormat,
);
gradient.needsUpdate = true;
export function toonMaterial(
  source: THREE.MeshStandardMaterial,
): THREE.MeshToonMaterial {
  return bend(
    new THREE.MeshToonMaterial({
      color: source.color,
      map: source.map,
      gradientMap: gradient,
      transparent: source.transparent,
      opacity: source.opacity,
      side: source.side,
      alphaTest: source.alphaTest,
    }),
  );
}
export function createModel(
  model: THREE.Object3D | undefined,
  fallback: THREE.Group,
): THREE.Object3D {
  return model ? model.clone() : fallback;
}
const models = new Map<ModelKind, THREE.Object3D>();
const pending = new Map<ModelKind, Set<THREE.Group>>();
const failed = new Set<ModelKind>();
function replace(group: THREE.Group, model: THREE.Object3D) {
  group.clear();
  group.add(createModel(model, group));
}
export function useModel(kind: ModelKind, fallback: THREE.Group): void {
  if (
    typeof window === 'undefined' ||
    new URLSearchParams(window.location.search).get('models') === 'off'
  )
    return;
  if (failed.has(kind)) return;
  const model = models.get(kind);
  if (model) replace(fallback, model);
  else {
    const groups = pending.get(kind) ?? new Set<THREE.Group>();
    groups.add(fallback);
    pending.set(kind, groups);
  }
}
export async function preloadModels(): Promise<void> {
  if (
    typeof window === 'undefined' ||
    new URLSearchParams(window.location.search).get('models') === 'off'
  )
    return;
  const loader = new GLTFLoader();
  await Promise.all(
    Object.entries(MODEL_SPECS).map(async ([key, dimensions]) => {
      const kind: ModelKind = key as ModelKind;
      try {
        const gltf = await loader.loadAsync(
          `${import.meta.env.BASE_URL}models/kaykit/${dimensions.file}`,
        );
        const root = gltf.scene;
        const meshes: THREE.Mesh[] = [];
        root.traverse((node) => {
          if (node instanceof THREE.Mesh) meshes.push(node);
        });
        meshes.forEach((node) => {
          const convert = (material: THREE.Material) =>
            material instanceof THREE.MeshStandardMaterial
              ? toonMaterial(material)
              : material;
          node.material = Array.isArray(node.material)
            ? node.material.map(convert)
            : convert(node.material);
          node.castShadow = true;
          node.receiveShadow = true;
          const outline = new THREE.Mesh(
            node.geometry,
            bend(
              new THREE.MeshBasicMaterial({
                color: '#2E2A26',
                side: THREE.BackSide,
              }),
            ),
          );
          outline.scale.setScalar(1.025);
          node.add(outline);
        });
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const scale = Math.min(
          dimensions.width / Math.max(size.x, size.z),
          dimensions.height / size.y,
        );
        root.scale.setScalar(scale);
        root.position.set(
          (-(box.min.x + box.max.x) * scale) / 2,
          -box.min.y * scale,
          (-(box.min.z + box.max.z) * scale) / 2,
        );
        models.set(kind, root);
        pending.get(kind)?.forEach((group) => replace(group, root));
      } catch {
        failed.add(kind);
        // Keep the original model if an asset or its dependencies cannot be loaded.
      } finally {
        pending.delete(kind);
      }
    }),
  );
}
