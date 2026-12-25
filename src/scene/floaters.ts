import * as THREE from "three";
import { V } from "./math";
import { breathe } from "./pace";
import { makeProp } from "./props";

const { lerp, clamp, smoothstep, smootherstep, damp } = THREE.MathUtils;

const LAYOUT = [
  {
    make: makeProp.keyboard,
    wide: V(-3.1, 1.75, 1.6),
    tall: V(-1.5, 3.1, 0),
    scale: 0.82,
    turn: V(-0.25, 0.45, 0.22),
  },
  {
    make: makeProp.laptop,
    wide: V(5.6, 1.75, 0),
    tall: V(2.0, 3.2, -1),
    scale: 0.95,
    turn: V(0.35, -0.6, -0.25),
  },
  {
    make: makeProp.bike,
    wide: V(-5.9, -0.5, -2),
    tall: V(-2.1, -1.1, 0),
    scale: 1.05,
    turn: V(0.1, 0.5, 0.3),
  },
  {
    make: makeProp.headphones,
    wide: V(-0.55, 2.5, -3),
    tall: V(0.4, 5.2, -3),
    scale: 1,
    turn: V(0.2, 0.55, -0.25),
  },
  {
    make: makeProp.mouse,
    wide: V(-3.0, 0.3, 0.5),
    tall: V(0.15, -2.5, 0),
    scale: 0.85,
    turn: V(1.05, 0.35, 0.5),
  },
  {
    make: makeProp.mug,
    wide: V(4.5, -0.85, 1.6),
    tall: V(2.0, -0.9, 1),
    scale: 0.85,
    turn: V(0.2, 0.3, -0.45),
  },
];

function makeFloater(f: (typeof LAYOUT)[number], i: number) {
  const object = f.make();
  const pivot = new THREE.Group();
  const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
  object.position.sub(center);
  pivot.add(object);
  pivot.scale.setScalar(f.scale);
  return { ...f, pivot, push: V(0, 0, 0), drift: V(0, 0, 0), speed: V(0, 0, 0), whirl: 0, phase: i * 1.9 };
}

type Floater = ReturnType<typeof makeFloater>;

interface FloaterState {
  shown: boolean;
  camera: THREE.PerspectiveCamera;
  pointer: THREE.Vector2;
  portrait: boolean;
  motion: number;
  entrance: number;
  leg: number;
  dt: number;
  clock: number;
}

export async function scatterFloaters(scene: THREE.Scene) {
  const items: Floater[] = [];
  const screen = new THREE.Vector3();
  for (const [i, f] of LAYOUT.entries()) {
    await breathe();
    const floater = makeFloater(f, i);
    scene.add(floater.pivot);
    items.push(floater);
  }

  const push = (hit: Floater, click: THREE.Vector2, camera: THREE.PerspectiveCamera) => {
    screen.copy(hit.pivot.position).project(camera);
    const dx = (screen.x - click.x) * camera.aspect;
    const dy = screen.y - click.y;
    const far = Math.max(Math.hypot(dx, dy), 0.05);
    hit.speed.add(screen.set((dx / far) * 2.6, (dy / far) * 2.6, -7));
    hit.whirl = 1;
  };

  const update = ({ shown, camera, pointer, portrait, motion, entrance, leg, dt, clock }: FloaterState) => {
    for (const [n, f] of items.entries()) {
      f.pivot.visible = shown;
      if (!f.pivot.visible) continue;
      const home = portrait ? f.tall : f.wide;
      const wide = portrait ? 1 : clamp(camera.aspect / 1.75, 0.6, 1.15);
      screen.copy(f.pivot.position).project(camera);
      const dx = (screen.x - pointer.x) * camera.aspect;
      const dy = screen.y - pointer.y;
      const force = motion * Math.max(0, 1 - Math.hypot(dx, dy) / 0.55);
      const angle = Math.atan2(dy, dx);
      f.push.x = damp(f.push.x, Math.cos(angle) * force * 1.1, 3, dt);
      f.push.y = damp(f.push.y, Math.sin(angle) * force * 1.1, 3, dt);
      f.speed.addScaledVector(f.drift, -1.6 * dt).multiplyScalar(Math.exp(-1.3 * dt));
      f.drift.addScaledVector(f.speed, dt);
      f.whirl = damp(f.whirl, 0, 0.9, dt);
      f.pivot.position.set(
        home.x * wide + Math.sin(clock * 0.5 + f.phase) * 0.12 + f.push.x + f.drift.x,
        home.y + Math.sin(clock * 0.7 + f.phase * 1.3) * 0.16 + f.push.y + f.drift.y,
        home.z + f.drift.z,
      );
      const grown = smootherstep(entrance * 1.5 - n * 0.09, 0, 1);
      const part = (1 + smoothstep(leg, 0.34, 0.7) * 2.2) * lerp(0.55, 1, grown);
      f.pivot.position.x *= part;
      f.pivot.position.y *= part;
      f.pivot.scale.setScalar(
        f.scale * Math.max(grown, 0.001) * Math.max(0.001, smoothstep(f.pivot.position.distanceTo(camera.position), 2.5, 6)),
      );
      f.pivot.rotation.set(
        f.turn.x + Math.sin(clock * 0.4 + f.phase) * 0.2 + f.push.y,
        f.turn.y + Math.sin(clock * 0.3 + f.phase) * 0.35 + f.push.x + f.whirl * Math.PI * 4,
        f.turn.z + Math.sin(clock * 0.35 + f.phase) * 0.15,
      );
    }
  };
  return { items, push, update };
}
