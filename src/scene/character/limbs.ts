import * as THREE from "three";
import { CLOTH, GOLD, INK, PLEAT, RUBBER, SHELL } from "./finishes";
import type { Puppet, Pull } from "./puppet";
import { above, ball, bellows, blend, flatten, hoop, limb, ring, sculpt, weave, type Point } from "../sculpt";
import type { Bone, Side } from "./skeleton";

const { lerp, smoothstep } = THREE.MathUtils;

export const SLEEVE = blend(0.02, limb([0, 0, 0], 0.17, [0, -0.25, 0], 0.145), limb([0, -0.4, 0], 0.136, [0, -0.54, 0], 0.162));

const FINGERTIPS: Point[] = [
  [-0.097, -0.245, 0.06],
  [-0.034, -0.275, 0.05],
  [0.032, -0.27, 0.05],
  [0.095, -0.235, 0.06],
];
const PALM = blend(
  0.03,
  ball([0, -0.095, 0], [0.105, 0.105, 0.062]),
  limb([0, 0, 0], 0.092, [0, -0.05, 0], 0.08),
  blend(0.006, ...FINGERTIPS.map((tip) => limb([tip[0] * 0.74, -0.15, 0.006], 0.0355, tip, 0.031))),
);
const glove = (side: number) => blend(0.03, PALM, limb([side * 0.07, -0.06, 0.02], 0.042, [side * 0.158, -0.15, 0.065], 0.034));

const BOOT = above(
  -0.2,
  blend(
    0.1,
    limb([0, -0.07, 0], 0.155, [0, -0.12, 0], 0.165),
    ball([0, -0.13, -0.02], [0.17, 0.11, 0.18]),
    ball([0, -0.135, 0.17], [0.192, 0.112, 0.2]),
  ),
);

const footprint = (profile: [number, number][]) =>
  weave(profile.length, 32, (row, column) => {
    const angle = ring(column, 32);
    const [grow, y] = profile[row];
    const forward = Math.sin(angle);
    const wide = Math.max(lerp(0.172, 0.2, (forward + 1) / 2) + grow, 0);
    return [flatten(Math.cos(angle), 0.8) * wide, y, 0.078 + flatten(forward, 0.8) * (0.3 + grow)];
  });

const bend = (upper: Bone, lower: Bone, from: number, to: number) => {
  return (_: number, y: number): Pull<Bone> => {
    const straight = smoothstep(y, from, to);
    return [
      [upper, straight],
      [lower, 1 - straight],
    ];
  };
};

export function makeArm(doll: Puppet<Bone>, S: Side, side: number) {
  const [arm, elbow, hand]: Bone[] = [`arm${S}`, `elbow${S}`, `hand${S}`];
  const sleeve = bend(arm, elbow, -0.42, -0.24);
  doll.dress(sculpt(SLEEVE, [-0.24, -0.76, -0.24], [0.24, 0.24, 0.24], 0.042), CLOTH, sleeve, arm);
  doll.dress(bellows(-0.33, 0.15, 0.136), PLEAT, sleeve, arm);
  doll.dress(hoop({ y: -0.285, radius: 0.115, thick: 0.036, tall: 0.034 }), SHELL, elbow, elbow);
  doll.dress(hoop({ y: -0.24, radius: 0.152, thick: 0.012, tall: 0.012 }), GOLD, elbow, elbow);
  doll.dress(sculpt(glove(side), [-0.24, -0.34, -0.14], [0.24, 0.12, 0.16], 0.021), RUBBER, hand, hand);
}

export function makeLeg(doll: Puppet<Bone>, S: Side) {
  const [leg, knee, foot]: Bone[] = [`leg${S}`, `knee${S}`, `foot${S}`];
  doll.dress(bellows(-0.34, 0.16, 0.168), PLEAT, bend(leg, knee, -0.41, -0.27), leg);
  doll.dress(sculpt(BOOT, [-0.3, -0.36, -0.32], [0.3, 0.26, 0.5], 0.044), RUBBER, foot, foot);
  doll.dress(hoop({ y: 0.045, radius: 0.165, thick: 0.036, tall: 0.034 }), SHELL, foot, foot);
  const sole = footprint([
    [-0.2, -0.24],
    [-0.03, -0.24],
    [-0.006, -0.232],
    [0, -0.21],
    [0, -0.18],
    [-0.008, -0.165],
    [-0.05, -0.16],
  ]);
  doll.dress(sole, INK, foot, foot);
  const welt = footprint([
    [-0.05, -0.168],
    [0.002, -0.165],
    [0.002, -0.145],
    [-0.05, -0.142],
  ]);
  doll.dress(welt, GOLD, foot, foot);
}
