import * as THREE from "three";
import { VIOLET } from "./palette";

export function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0820");
  const panel = (color: string, power: number, x: number, y: number, z: number, w: number, h: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel("#ffffff", 9, -5, 5, 6, 3, 3);
  panel(VIOLET, 2.4, 7, 0, 2, 3, 9);
  panel("#ff8a5c", 1.6, 0, -6, 3, 9, 3);
  panel("#8f9dff", 1.2, -7, -1, -3, 5, 8);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene);
  pmrem.dispose();
  return target.texture;
}
