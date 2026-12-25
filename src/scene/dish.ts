import * as THREE from "three";
import { V } from "./math";

export function makeDish() {
  const dish = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: "#d9d5e6", roughness: 0.4, metalness: 0.5 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.3, 16), metal);
  mast.position.y = 0.6;
  const curve = (lift: number) =>
    Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * 0.75, (i / 11) ** 2 * 0.3 + lift));
  const bowl = new THREE.Group();
  bowl.add(new THREE.Mesh(new THREE.LatheGeometry([...curve(0), ...curve(0.03).reverse()], 40), metal));
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), metal);
  horn.position.y = 0.3;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffb454" }));
  tip.position.y = 0.62;
  bowl.add(horn, tip);
  bowl.position.y = 1.25;
  bowl.rotation.set(0.5, 0, 0.6);
  dish.add(mast, bowl);
  const up = V(-0.29, 1, -0.06).normalize();
  dish.position.copy(up).multiplyScalar(7.95);
  dish.quaternion.setFromUnitVectors(V(0, 1, 0), up);
  return dish;
}
