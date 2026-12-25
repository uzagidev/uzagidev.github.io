import * as THREE from "three";
import { CLOTH, GOLD, INK, SHELL, STEEL, TRIM } from "./finishes";
import type { Puppet, Pull } from "./puppet";
import { ball, blend, box, girth, hoop, lay, limb, ring, sculpt, turned, type Point } from "../sculpt";
import type { Bone } from "./skeleton";

const { smoothstep } = THREE.MathUtils;

const leg = (x: number) =>
  blend(0.02, limb([x, -0.58, 0], 0.2, [x, -0.82, 0], 0.175), limb([x, -0.98, 0], 0.165, [x, -1.15, 0], 0.17));

export const TORSO = blend(
  0.06,
  blend(0.14, ball([0, 0.03, -0.01], [0.36, 0.32, 0.29]), ball([0, -0.19, 0.02], [0.42, 0.3, 0.345])),
  blend(0.12, ball([0, -0.5, 0], [0.38, 0.22, 0.31]), blend(0.02, leg(-0.19), leg(0.19))),
);

function hold(x: number, y: number): Pull<Bone> {
  const S = x < 0 ? "L" : "R";
  const upper = smoothstep(y, -0.42, -0.26);
  const lower = (1 - upper) * (1 - smoothstep(y, -0.72, -0.5));
  const shin = 1 - smoothstep(y, -0.97, -0.83);
  return [
    ["chest", upper],
    ["hips", 1 - upper - lower],
    [`leg${S}`, lower * (1 - shin)],
    [`knee${S}`, lower * shin],
  ];
}

export function makeTorso(doll: Puppet<Bone>) {
  doll.dress(sculpt(TORSO, [-0.576, -1.4, -0.5], [0.576, 0.45, 0.5], 0.048), CLOTH, hold);
}

export function makeBands(doll: Puppet<Bone>) {
  doll.dress(hoop({ y: -0.345, radius: girth(TORSO, -0.345), thick: 0.022, tall: 0.034, columns: 48 }), TRIM, "hips");
  doll.dress(hoop({ y: 0.265, radius: 0.33, thick: 0.045, tall: 0.042, columns: 48 }), STEEL, "chest");
  doll.dress(hoop({ y: 0.205, radius: 0.345, thick: 0.035, tall: 0.03, columns: 48 }), TRIM, "chest");
  const neck = turned([
    [0.34, 0.25],
    [0.29, 0.275],
    [0.2, 0.3],
    [0, 0.31],
  ]);
  doll.dress(neck, INK, "chest");
}

function makeHose(points: Point[]) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(path, 22, 0.021, 7);
}

export function makeMonitor(doll: Puppet<Bone>) {
  const unit = box([-0.03, -0.17, 0.34], [0.17, 0.1, 0.065], 0.045);
  doll.dress(sculpt(unit, [-0.24, -0.31, 0.24], [0.18, -0.03, 0.44], 0.027), STEEL, "chest");
  const screen = box([-0.09, -0.168, 0.4], [0.08, 0.0575, 0.015], 0.012);
  doll.dress(sculpt(screen, [-0.19, -0.25, 0.37], [0.01, -0.09, 0.43], 0.016), INK, "chest");

  const beat = [
    [-0.15, 0],
    [-0.115, 0],
    [-0.1, 0.022],
    [-0.085, -0.026],
    [-0.07, 0.012],
    [-0.058, 0],
    [-0.03, 0],
  ].map(([x, y]) => new THREE.Vector3(x, y - 0.168, 0.4165));
  const pulse = new THREE.CurvePath<THREE.Vector3>();
  beat.slice(1).forEach((p, i) => pulse.add(new THREE.LineCurve3(beat[i], p)));
  doll.dress(new THREE.TubeGeometry(pulse, 24, 0.0038, 4), { color: "#5cf0d2", glow: 1 }, "chest");

  ["#ff7a59", "#ffb454", "#5cf0d2"].forEach((color, i) => {
    const profile: [number, number][] = [
      [0.02, 0],
      [0.02, 0.01],
      [0.013, 0.018],
      [0, 0.021],
    ];
    const lamp = turned(profile, 14)
      .rotateX(Math.PI / 2)
      .translate(0.075, -0.12 - i * 0.05, 0.402);
    doll.dress(lamp, { color, rough: 0.4, glow: 0.9 }, "chest");
  });

  for (const side of [-1, 1]) {
    const hose = makeHose([
      [side * 0.12 - 0.03, -0.2, 0.36],
      [side * 0.24 - 0.02, -0.24, 0.36],
      [side * 0.38, -0.23, 0.25],
      [side * 0.46, -0.19, 0.04],
      [side * 0.43, -0.16, -0.18],
      [side * 0.32, -0.14, -0.36],
    ]);
    doll.dress(hose, side < 0 ? TRIM : GOLD, "chest");
  }
}

function makeStar(x: number, y: number, size: number) {
  const points = [x, y, 0];
  const index: number[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = ring(i, 10) + Math.PI / 2;
    const r = size * (i % 2 ? 0.382 : 1);
    points.push(x + Math.cos(angle) * r, y + Math.sin(angle) * r, 0);
    index.push(0, i + 1, ((i + 1) % 10) + 1);
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  star.setIndex(index);
  return star;
}

export function makeFlag(doll: Puppet<Bone>) {
  const [x, y] = [0.17, 0.055];
  const cloth = new THREE.PlaneGeometry(0.21, 0.14, 8, 6).translate(x, y, 0);
  doll.dress(lay(cloth, TORSO, 0.008), { color: "#da251d" }, "chest");
  doll.dress(lay(makeStar(x, y, 0.042), TORSO, 0.013), { color: "#ffe600" }, "chest");
}

export function makePack(doll: Puppet<Bone>) {
  const pack = box([0, -0.04, -0.43], [0.36, 0.38, 0.14], 0.11);
  doll.dress(sculpt(pack, [-0.48, -0.54, -0.68], [0.48, 0.46, -0.2], 0.06), SHELL, "chest");
  for (const side of [-1, 1]) {
    const tank = new THREE.CapsuleGeometry(0.095, 0.5, 5, 16).translate(side * 0.35, -0.04, -0.45);
    doll.dress(tank, TRIM, "chest");
    const clasp = hoop({ y: 0.16, radius: 0.095, thick: 0.012, tall: 0.016, columns: 20 });
    doll.dress(clasp.translate(side * 0.35, 0, -0.45), GOLD, "chest");
    const nozzle = turned(
      [
        [0.13, -0.16],
        [0.12, -0.16],
        [0.085, -0.02],
        [0.075, 0.06],
      ],
      20,
    );
    doll.dress(nozzle.translate(side * 0.2, -0.42, -0.45), INK, "chest");
  }
}
