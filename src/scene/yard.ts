import * as THREE from "three";
import { content } from "../content";
import { Crate } from "./crates";
import { makeGroundShadow } from "./ground";
import { V } from "./math";
import { breathe } from "./pace";
import type { Planet } from "./planet";
import { Rover } from "./rover";
import { MARS_VIEW } from "./stations";

const { smoothstep, damp } = THREE.MathUtils;
const CRATE_STEP = 1.15;
const ROVER = 1.3;

interface YardState {
  wanted: number;
  near: number;
  focus: [number, number];
  dt: number;
  clock: number;
  still: boolean;
  cut: boolean;
  pixels: number;
}

export async function buildYard(mars: Planet) {
  const roll = new THREE.Group();
  const rover = new Rover(9);
  const roverSpot = new THREE.Group();
  {
    const toward = MARS_VIEW.clone().normalize();
    const right = V(0, 1, 0).cross(toward).normalize();
    const top = toward.clone().cross(right).multiplyScalar(Math.cos(0.36)).addScaledVector(toward, Math.sin(0.36));
    mars.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, top, right.clone().cross(top)));
    mars.ball.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.77, 0.3, 0.56).normalize());
    roll.add(mars.ball);
    roverSpot.rotation.z = 0.23;
    rover.group.position.y = 9;
    rover.group.scale.setScalar(ROVER);
    const shade = makeGroundShadow(roverSpot, 1);
    shade.position.y = 9.04;
    shade.rotation.x = -Math.PI / 2;
    shade.scale.set(2.6, 1.6, 1);
    shade.material.uniforms.uA.value = 1.3;
    roverSpot.add(rover.group);
    mars.group.add(roll, roverSpot);
  }
  const crates: Crate[] = [];
  for (const [i, { items }] of content.vi.tools.groups.entries()) {
    await breathe();
    const crate = new Crate(i, items);
    const holder = new THREE.Group();
    holder.rotation.z = -i * CRATE_STEP - 0.2;
    crate.group.position.y = 8.95;
    crate.group.rotation.y = -0.22;
    crate.group.scale.setScalar(1.18);
    const shade = makeGroundShadow(holder, 1);
    shade.position.y = 9.04;
    shade.rotation.x = -Math.PI / 2;
    shade.scale.set(1.85, 1.4, 1);
    shade.material.uniforms.uA.value = 1.3;
    holder.add(crate.group);
    roll.add(holder);
    crates.push(crate);
  }

  let trip = 0;
  const update = ({ wanted, near, focus, dt, clock, still, cut, pixels }: YardState) => {
    const old = cut ? wanted : trip;
    trip = cut ? wanted : damp(trip, wanted, 3.6, dt);
    if (Math.abs(trip - wanted) < 0.0005) trip = wanted;
    roll.rotation.z = trip * CRATE_STEP;
    const road = CRATE_STEP * 9;
    const here = Math.round(trip);
    const parked = near * (1 - smoothstep(Math.abs(trip - here), 0.06, 0.22));
    crates.forEach((crate, n) =>
      crate.update(n === here && parked > 0.5 ? 1 : 0, n === focus[0] ? focus[1] : -1, dt, clock, still, cut),
    );
    rover.pixels = pixels;
    rover.update((trip * road) / ROVER, ((trip - old) * road) / ROVER, crates[here].open, dt, clock);
  };
  return { rover, crates, update };
}
