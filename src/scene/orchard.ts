import * as THREE from "three";
import { landmarks } from "../content";
import { makeGroundShadow, restingHeight } from "./ground";
import { makeLandmark } from "./moonprops";
import { breathe } from "./pace";
import type { Planet } from "./planet";

const LATITUDE = 0.66;
const HOVER = 1;

export async function plantOrchard(moon: Planet) {
  const spin = new THREE.Group();
  moon.group.rotation.x = 0.06;
  moon.group.add(spin);
  spin.add(moon.ball);
  moon.ball.rotation.y = -Math.PI / 2;
  const beacons: THREE.Object3D[] = [];
  const fruits: { pivot: THREE.Object3D; home: THREE.Vector3; phase: number }[] = [];
  for (const [i, name] of landmarks.entries()) {
    await breathe();
    const angle = (i / landmarks.length) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.set(-LATITUDE, angle, 0, "YXZ");
    const mark = makeLandmark[name]();
    mark.rotation.x = Math.PI / 2 - { dragonfruit: 0.1, watermelon: 0.05, mangosteen: 0.1, pineapple: 0.1 }[name];
    mark.scale.setScalar({ dragonfruit: 1.95, watermelon: 2, mangosteen: 2.15, pineapple: 1.95 }[name]);
    mark.position.z = restingHeight(mark, 12) + HOVER;
    mark.children.forEach((fruit, n) => {
      fruit.position.x *= 1.4;
      fruit.position.z *= 1.3;
      fruit.position.y += n * 0.16;
      fruits.push({ pivot: fruit, home: fruit.position.clone(), phase: i * 1.7 + n * 2.4 });
    });
    const shade = makeGroundShadow(holder, 1);
    shade.rotation.x = 0.2;
    shade.position.set(0, -12.03 * Math.sin(0.2), 12.03 * Math.cos(0.2));
    const [wide, deep] = { dragonfruit: [3.1, 2.6], watermelon: [3.3, 2.8], mangosteen: [3.7, 3.1], pineapple: [2.9, 2.3] }[name];
    shade.scale.set(wide * 0.85, deep * 0.5, 1);
    shade.material.uniforms.uA.value = 1.15;
    holder.add(mark);
    spin.add(holder);
    beacons.push(mark);
  }

  const update = (clock: number) => {
    for (const { pivot, home, phase } of fruits) {
      pivot.position.set(
        home.x + Math.sin(clock * 0.5 + phase) * 0.05,
        home.y + Math.sin(clock * 0.9 + phase) * 0.13,
        home.z + Math.cos(clock * 0.4 + phase) * 0.05,
      );
      pivot.rotation.set(Math.sin(clock * 0.6 + phase) * 0.16, clock * 0.25 + phase, Math.sin(clock * 0.5 + phase * 2) * 0.16);
    }
  };
  return { spin, beacons, update };
}
