import * as THREE from "three";
import { landmarks, type LandmarkName } from "../content";
import { makeClay } from "./clay";
import { FRUITS } from "./fruits";
import { makeGroundShadows } from "./ground";
import { breathe } from "./pace";
import { SUN, type Planet } from "./planet";

type Fruit = keyof typeof FRUITS;
type Spot = [fruit: Fruit, x: number, y: number, gap: number, size: number, lean: number];

const MOON = 12;
const LATITUDE = 0.66;
const TOWARD = 0.32;

const BUNCHES: Record<LandmarkName, Spot[]> = {
  dragonfruit: [
    ["dragonfruit", -1.3, 0.2, 0.7, 2.6, 0.16],
    ["bananas", 2.3, -1.1, 1.3, 2.2, -0.2],
  ],
  watermelon: [
    ["watermelon", -1.2, 0.5, 0.7, 2.6, 0.14],
    ["strawberry", 2.3, -0.6, 1.7, 2, -0.25],
    ["strawberry", 1.1, -2.1, 0.8, 1.6, 0.35],
  ],
  mangosteen: [
    ["mangosteen", -1.4, 0.7, 0.7, 2.4, 0.2],
    ["mangosteen", 1.9, -0.4, 1.7, 2, -0.3],
    ["mangosteen", 0.2, -2.1, 0.7, 1.7, -0.1],
  ],
  pineapple: [
    ["pineapple", -1.2, 0.1, 0.7, 2.4, 0.14],
    ["orange", 2.2, -0.6, 1.6, 2.1, -0.2],
    ["orange", 0.9, -2.1, 0.7, 1.8, 0.25],
  ],
};

export async function plantOrchard(moon: Planet) {
  const spin = new THREE.Group();
  moon.group.rotation.x = 0.06;
  moon.group.add(spin);
  spin.add(moon.ball);
  moon.ball.rotation.y = -Math.PI / 2;

  const clay = makeClay();
  const grown = new Map<Fruit, THREE.BufferGeometry>();
  const beacons: THREE.Object3D[] = [];
  const floating: { pivot: THREE.Group; fruit: THREE.Mesh; home: THREE.Vector3; lean: number; size: number }[] = [];
  for (const [i, name] of landmarks.entries()) {
    const angle = (i / landmarks.length) * Math.PI * 2;
    const facing = new THREE.Euler(-LATITUDE, angle, 0, "YXZ");
    const beacon = new THREE.Object3D();
    beacon.position.set(0, 0, MOON + 2).applyEuler(facing);
    spin.add(beacon);
    beacons.push(beacon);
    for (const [kind, x, y, gap, size, lean] of BUNCHES[name]) {
      if (!grown.has(kind)) {
        await breathe();
        grown.set(kind, FRUITS[kind]());
      }
      const geometry = grown.get(kind)!;
      const far = MOON + gap + geometry.boundingSphere!.radius * size;
      const home = new THREE.Vector3(x, y, Math.sqrt(far * far - x * x - y * y)).applyEuler(facing);
      const fruit = new THREE.Mesh(geometry, clay);
      fruit.scale.setScalar(size);
      const pivot = new THREE.Group();
      pivot.rotation.set(TOWARD, angle, lean, "YXZ");
      pivot.add(fruit);
      spin.add(pivot);
      floating.push({ pivot, fruit, home, lean, size });
    }
  }
  const shadows = makeGroundShadows(spin, floating.length);

  const sun = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const update = (clock: number) => {
    sun.copy(SUN).applyQuaternion(spin.getWorldQuaternion(turn).invert());
    floating.forEach(({ pivot, fruit, home, lean, size }, i) => {
      const phase = i * 2.4;
      pivot.position.copy(home).multiplyScalar(1 + Math.sin(clock * 0.9 + phase) * 0.01);
      pivot.rotation.x = TOWARD + Math.sin(clock * 0.6 + phase) * 0.08;
      pivot.rotation.z = lean + Math.sin(clock * 0.5 + phase * 2) * 0.1;
      fruit.rotation.y = clock * 0.3 + phase;

      const along = pivot.position.dot(sun);
      const depth = along * along - pivot.position.lengthSq() + MOON * MOON;
      const lit = along > 0 && depth > 0;
      spot.copy(pivot.position).addScaledVector(sun, lit ? Math.sqrt(depth) - along : 0);
      spot.normalize();
      turn.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, spot);
      matrix.compose(spot.multiplyScalar(MOON + 0.03), turn, scale.setScalar(lit ? size * 0.75 : 0));
      shadows.setMatrixAt(i, matrix);
    });
    shadows.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { spin, beacons, update };
}
