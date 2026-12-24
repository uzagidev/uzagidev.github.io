import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Mergeable = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

const canMerge = (o: THREE.Object3D): o is Mergeable =>
  o instanceof THREE.Mesh &&
  !(o instanceof THREE.InstancedMesh) &&
  !(o.material instanceof THREE.ShaderMaterial) &&
  !o.userData.keep;

function mergeInto(parent: THREE.Object3D, meshes: Mergeable[], toParent: (m: Mergeable) => THREE.Matrix4) {
  const byMaterial = new Map<THREE.Material, Mergeable[]>();
  for (const m of meshes) byMaterial.set(m.material, [...(byMaterial.get(m.material) ?? []), m]);
  for (const [material, group] of byMaterial) {
    if (group.length < 2) continue;
    const parts = group.map((m) => {
      // Giữ chỉ mục để card đồ hoạ không phải tính lại đỉnh dùng chung
      const g = m.geometry.clone();
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      g.clearGroups();
      return g.applyMatrix4(toParent(m));
    });
    const merged = new THREE.Mesh(mergeGeometries(parts), material);
    parts.forEach((g) => g.dispose());
    group.forEach((m) => {
      m.removeFromParent();
      m.geometry.dispose();
    });
    parent.add(merged);
  }
}

/** Gộp mọi mesh cùng vật liệu trong một vật cứng, để mỗi vật chỉ tốn vài lệnh vẽ. */
export function mergeRigid<T extends THREE.Object3D>(root: T): T {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const meshes: Mergeable[] = [];
  root.traverse((o) => canMerge(o) && meshes.push(o));
  mergeInto(root, meshes, (m) => inverse.clone().multiply(m.matrixWorld));
  return root;
}

/** Như trên nhưng giữ nguyên các khớp: chỉ gộp mesh nằm trực tiếp trong cùng một nhóm. */
export function mergeJoints(root: THREE.Object3D) {
  const groups: THREE.Object3D[] = [];
  root.traverse((o) => o instanceof THREE.Group && groups.push(o));
  for (const g of groups) {
    mergeInto(g, g.children.filter(canMerge), (m) => {
      m.updateMatrix();
      return m.matrix;
    });
  }
}
