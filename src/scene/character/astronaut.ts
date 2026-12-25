import * as THREE from "three";
import { makeFlameMaterial } from "../flame";
import { makeVisor } from "./helmet";
import { NIGHT } from "../palette";
import { add, canvasTexture, drawLogo } from "../props";
import { JOINTS, type Bone } from "./skeleton";
import { sewSuit } from "./suit";

const { clamp, damp, smoothstep } = THREE.MathUtils;

type Turn = [number, number, number];
type Pose = Partial<Record<Bone, Turn>>;
type Suit = Awaited<ReturnType<typeof sewSuit>>;

const POSES = {
  float: {
    hips: [0.05, 0, 0.04],
    chest: [0.08, -0.1, -0.05],
    head: [0.02, -0.05, 0.1],
    armL: [-0.25, 0, -1.5],
    elbowL: [-0.35, 0, -0.35],
    handL: [0, 0.35, -0.15],
    armR: [-0.35, 0, 0.8],
    elbowR: [-0.75, 0, -0.35],
    handR: [0, -0.9, 0],
    legL: [-0.75, 0.15, -0.14],
    kneeL: [1.15, 0, 0],
    footL: [0.25, 0, 0],
    legR: [0.18, -0.1, 0.16],
    kneeR: [0.45, 0, 0],
    footR: [0.5, 0, 0],
    earR: [0, 0, -0.15],
    tipR: [0.9, 0, -0.3],
  },
  fly: {
    head: [-0.5, 0, 0],
    armL: [0.25, 0, -0.35],
    elbowL: [-0.12, 0, 0],
    handL: [0, 1.2, 0],
    armR: [-2.95, 0, 0.3],
    elbowR: [-0.08, 0, 0],
    legL: [0.12, 0, -0.1],
    kneeL: [0.12, 0, 0],
    footL: [0.5, 0, 0],
    legR: [0.28, 0, 0.1],
    kneeR: [0.42, 0, 0],
    footR: [0.5, 0, 0],
    earL: [-0.6, 0, 0],
    tipL: [-0.4, 0, 0],
    earR: [-0.6, 0, 0],
    tipR: [-0.4, 0, 0],
  },
  sit: {
    head: [0.05, 0, 0],
    armL: [-0.75, 0, -0.12],
    elbowL: [-0.85, 0, 0],
    handL: [0, 1.2, 0],
    armR: [-0.75, 0, 0.12],
    elbowR: [-0.85, 0, 0],
    handR: [0, -1.2, 0],
    legL: [-1.5, 0, -0.08],
    kneeL: [1.5, 0, 0],
    legR: [-1.5, 0, 0.08],
    kneeR: [1.5, 0, 0],
    earL: [-0.3, 0, 0],
    earR: [-0.3, 0, 0],
  },
  wave: {
    hips: [0, 0, -0.05],
    chest: [-0.03, 0.05, 0.1],
    head: [-0.04, 0.02, -0.14],
    armL: [-0.1, 0, -1.88],
    elbowL: [-0.15, 0, -0.58],
    handL: [0, 0, -0.1],
    armR: [0.1, 0, 0.9],
    elbowR: [-0.2, 0, -1.55],
    handR: [0, -0.9, -0.3],
    legL: [-0.05, 0, -0.08],
    kneeL: [0.08, 0, 0],
    footL: [0, -0.3, 0.05],
    legR: [0, 0, 0.15],
    footR: [0, 0.2, -0.05],
    tipR: [0.55, 0, -0.3],
  },
} satisfies Record<string, Pose>;

type PoseName = keyof typeof POSES;

interface Mood {
  clock: number;
  dt: number;
  motion: number;
  look: THREE.Vector2;
  cheer: boolean;
}

const NAMES = Object.keys(POSES) as PoseName[];
const BONES = Object.keys(JOINTS) as Bone[];
const LIMBS: [Bone, Bone][] = [
  ["armL", "elbowL"],
  ["armR", "elbowR"],
  ["legL", "kneeL"],
  ["legR", "kneeR"],
];
const STILL: Turn = [0, 0, 0];

const noise = (n: number) => (Math.sin(n * 91.7) * 4375.5) % 1;
const blink = (clock: number, period: number) => smoothstep(Math.abs((clock % period) - period / 2), 0.03, 0.1);

class Spring {
  private value = 0;
  private speed = 0;

  lag(target: number, dt: number) {
    this.speed += ((target - this.value) * 130 - this.speed * 7) * dt;
    this.value = clamp(this.value + this.speed * dt, target - 0.35, target + 0.35);
    return this.value - target;
  }
}

export class Astronaut {
  static readonly FOOT = 1.44;
  readonly group = new THREE.Group();
  private readonly visor = makeVisor();
  private readonly flameMaterial = makeFlameMaterial();
  private readonly flames: THREE.Mesh[] = [];
  private readonly face = new THREE.Vector2();
  private readonly eyes = new THREE.Vector2();
  private readonly nod = new Spring();
  private readonly tilt = new Spring();
  private readonly bounce = new Spring();

  static async make() {
    return new Astronaut(await sewSuit());
  }

  private constructor(private readonly suit: Suit) {
    const { mesh, bones } = suit;
    this.group.add(mesh);
    bones.head.add(this.visor);
    const badge = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = NIGHT;
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 240, 56);
      ctx.fill();
      drawLogo(ctx, 128, 132, 200);
    });
    const plate = new THREE.MeshBasicMaterial({ map: badge, transparent: true });
    add(bones.chest, new THREE.PlaneGeometry(0.42, 0.42), plate, 0, 0.31, -0.575).rotation.y = Math.PI;
    for (const x of [-0.2, 0.2]) {
      const cone = new THREE.CylinderGeometry(0.1, 0.02, 1.4, 20, 1, true).translate(0, -0.7, 0);
      this.flames.push(add(bones.chest, cone, this.flameMaterial, x, -0.25, -0.45));
    }
  }

  update(weights: Record<PoseName, number>, { clock, dt, motion, look, cheer }: Mood) {
    this.pose(weights);
    const { bones } = this.suit;
    const loose = motion * (1 - weights.wave - weights.sit * 0.8);
    LIMBS.forEach(([root, joint], i) => {
      const sway = Math.sin(clock * 0.9 + i * 1.7) * 0.07 * loose;
      bones[root].rotation.x += sway;
      bones[root].rotation.z += sway * 0.6;
      bones[joint].rotation.x += sway;
    });
    const waving = weights.wave * motion;
    bones.elbowL.rotation.z += Math.sin(clock * 5.2) * 0.26 * waving;
    bones.handL.rotation.z += Math.sin(clock * 5.2 - 0.8) * 0.24 * waving;
    const lean = Math.sin(clock * 1.3) * 0.03 * waving;
    bones.chest.rotation.z += lean;
    bones.chest.rotation.x += Math.sin(clock * 1.7) * 0.02 * motion;

    this.turnHead(clock, dt, motion, look);
    bones.head.rotation.z -= lean * 1.6;
    this.flapEars(clock, dt, motion, 1 - weights.sit - weights.fly);

    const { uOpen, uJoy } = this.visor.material.uniforms;
    const glad = cheer || (weights.wave > 0.5 && Math.sin(clock * 0.9) > -0.25);
    uJoy.value = damp(uJoy.value, glad ? 1 : 0, 16, dt);
    uOpen.value = Math.min(blink(clock, 3.9), blink(clock, 9.7));

    const power = weights.fly * 0.8;
    this.flameMaterial.uniforms.uPower.value = power;
    this.flameMaterial.uniforms.uTime.value = clock;
    for (const flame of this.flames) {
      flame.visible = power > 0.02;
      flame.scale.y = 0.3 + power * 0.5;
    }
  }

  private pose(weights: Record<PoseName, number>) {
    for (const bone of BONES) {
      let [x, y, z] = /^ear/.test(bone) ? JOINTS[bone].turn! : STILL;
      for (const name of NAMES) {
        const turn = (POSES[name] as Pose)[bone];
        if (!turn) continue;
        x += turn[0] * weights[name];
        y += turn[1] * weights[name];
        z += turn[2] * weights[name];
      }
      this.suit.bones[bone].rotation.set(x, y, z);
    }
  }

  private turnHead(clock: number, dt: number, motion: number, look: THREE.Vector2) {
    const { face, eyes } = this;
    const beat = Math.floor(clock / 2.3);
    const idle = look.x || look.y ? 0 : 0.45 * motion;
    face.set(damp(face.x, look.x, 5, dt), damp(face.y, look.y, 5, dt));
    eyes.set(damp(eyes.x, look.x + noise(beat) * idle, 13, dt), damp(eyes.y, look.y + noise(beat + 0.5) * idle, 13, dt));
    const { rotation } = this.suit.bones.head;
    rotation.x -= face.y;
    rotation.y += Math.sin(clock * 0.5) * 0.12 * motion + face.x;
    rotation.z -= face.x * 0.12;
    const { uLook } = this.visor.material.uniforms;
    uLook.value.copy(eyes).multiplyScalar(1.9).addScaledVector(face, -1.3).clampScalar(-1, 1);
  }

  private flapEars(clock: number, dt: number, motion: number, free: number) {
    const { head, earL, earR, tipL, tipR } = this.suit.bones;
    const back = this.nod.lag(head.rotation.x, dt) * 1.4 - this.bounce.lag(this.group.position.y, dt) * 1.6 * free;
    const side = this.tilt.lag(head.rotation.z - head.rotation.y * 0.4, dt) * 1.3;
    for (const ear of [earL, earR]) {
      ear.rotation.x += back;
      ear.rotation.z += side;
    }
    for (const tip of [tipL, tipR]) {
      tip.rotation.x += back * 1.5;
      tip.rotation.z += side * 1.3;
    }
    earR.rotation.z += Math.max(Math.sin(clock * 1.1), 0) ** 60 * Math.sin(clock * 38) * 0.16 * motion;
  }
}
