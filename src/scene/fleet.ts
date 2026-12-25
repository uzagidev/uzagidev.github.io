import * as THREE from "three";
import { V } from "./math";
import { breathe } from "./pace";
import { makeCraft } from "./spacecraft";
import { liftAt, type Station } from "./stations";

const { lerp, smoothstep, smootherstep } = THREE.MathUtils;

const LAYOUT = [
  {
    name: "station" as const,
    make: makeCraft.station,
    at: 1,
    wide: V(0.62, -0.6, 21),
    tall: V(-0.62, 0.72, 21),
    scale: 1.05,
    turn: V(0.75, 0.5, 0.2),
  },
  {
    name: "hubble" as const,
    make: makeCraft.hubble,
    at: 1,
    wide: V(0.3, 0.56, 25),
    tall: V(0.45, -0.74, 24),
    scale: 1,
    turn: V(0.35, 0.5, 0.3),
  },
  {
    name: "sputnik" as const,
    make: makeCraft.sputnik,
    at: 1.5,
    wide: V(-0.45, 0.35, 16),
    tall: V(0.45, 0.5, 18),
    scale: 1,
    turn: V(0.2, 0.5, -0.35),
  },
  {
    name: "webb" as const,
    make: makeCraft.webb,
    at: 2,
    tallAt: 2.25,
    wide: V(-0.6, -0.7, 24),
    tall: V(-0.4, -0.35, 28),
    scale: 1,
    turn: V(0.35, 0.6, 0.12),
  },
  {
    name: "juno" as const,
    make: makeCraft.juno,
    at: 3,
    tallAt: 2.5,
    wide: V(0.42, -0.7, 22),
    tall: V(-0.45, 0.5, 20),
    scale: 0.85,
    turn: V(-0.25, -0.5, 0.2),
  },
  {
    name: "voyager" as const,
    make: makeCraft.voyager,
    at: 4,
    tallAt: 3.5,
    wide: V(0.69, 0.56, 27),
    tall: V(0.35, 0.55, 19),
    scale: 1.1,
    turn: V(0.1, -0.5, 0.15),
  },
];

export async function launchFleet(scene: THREE.Scene) {
  const crafts = LAYOUT.map((f, i) => ({
    ...f,
    when: f.at,
    pivot: new THREE.Group(),
    home: V(0, 0, 0),
    facing: new THREE.Quaternion(),
    phase: i * 2.3,
  }));
  const sway = new THREE.Quaternion();
  const euler = new THREE.Euler();
  for (const craft of crafts) {
    await breathe();
    craft.pivot.add(craft.make());
    craft.pivot.scale.setScalar(craft.scale);
    scene.add(craft.pivot);
  }

  const place = (stations: Station[], curves: THREE.CatmullRomCurve3[], portrait: boolean, aspect: number) => {
    const eye = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    for (const craft of crafts) {
      craft.when = (portrait && craft.tallAt) || craft.at;
      const i = Math.min(Math.floor(craft.when), stations.length - 2);
      const leg = Math.min(1, (craft.when - i) / (i === stations.length - 2 ? 0.74 : 1));
      const [a, b] = [stations[i], stations[i + 1]];
      const ease = smootherstep(leg, 0, 1);
      curves[i].getPoint(ease, eye.position);
      eye.lookAt(look.lerpVectors(a.look, b.look, smoothstep(leg, 0.04, 0.6)));
      const still = Number.isInteger(craft.when) ? 1 : 0;
      const half = Math.tan(THREE.MathUtils.degToRad(still ? 20 : 27)) / (portrait ? Math.min(1, aspect * 1.25) : 1);
      const { x, y, z } = portrait ? craft.tall : craft.wide;
      const shift = portrait ? 0 : lerp(a.shift, b.shift, ease) * still;
      craft.home
        .set(
          (x - 2 * shift) * half * aspect * z,
          (y - 2 * lerp(liftAt(i, portrait), liftAt(i + 1, portrait), ease)) * half * z,
          -z,
        )
        .applyQuaternion(eye.quaternion)
        .add(eye.position);
      craft.facing.copy(eye.quaternion);
    }
  };

  const update = (t: number, clock: number) => {
    for (const craft of crafts) {
      craft.pivot.visible = Math.abs(craft.when - t) < 0.7;
      if (!craft.pivot.visible) continue;
      const beat = clock * 0.22 + craft.phase;
      craft.pivot.position.copy(craft.home);
      craft.pivot.position.x += Math.sin(beat) * 0.35;
      craft.pivot.position.y += Math.sin(beat * 1.4) * 0.22;
      euler.set(craft.turn.x + Math.sin(beat * 0.9) * 0.14, craft.turn.y + Math.sin(beat * 0.7) * 0.3, craft.turn.z);
      craft.pivot.quaternion.copy(craft.facing).multiply(sway.setFromEuler(euler));
    }
  };
  return { crafts, place, update };
}
