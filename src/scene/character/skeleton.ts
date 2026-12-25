import type { Joint } from "./puppet";
import type { Point } from "../sculpt";

export type Side = "L" | "R";
type Trunk = "hips" | "chest" | "head";
export type Bone = Trunk | `${"ear" | "tip" | "arm" | "elbow" | "hand" | "leg" | "knee" | "foot"}${Side}`;

export const SIDES: [Side, number][] = [
  ["L", -1],
  ["R", 1],
];

export const SHOULDER: Point = [0.385, 0.1, -0.01];
export const SPLAY = 0.6;
const HIPS = -0.46;
const WAIST = -0.32;

const mirrored = (S: Side, side: number) =>
  ({
    [`ear${S}`]: { parent: "head", at: [side * 0.25, 0.68, -0.05], turn: [-0.12, -side * 0.25, -side * 0.2] },
    [`tip${S}`]: { parent: `ear${S}`, at: [0, 0.32, 0] },
    [`arm${S}`]: {
      parent: "chest",
      at: [side * SHOULDER[0], SHOULDER[1] - WAIST, SHOULDER[2]],
      turn: [0, 0, side * SPLAY],
    },
    [`elbow${S}`]: { parent: `arm${S}`, at: [0, -0.33, 0] },
    [`hand${S}`]: { parent: `elbow${S}`, at: [0, -0.3, 0] },
    [`leg${S}`]: { parent: "hips", at: [side * 0.19, -0.1, 0] },
    [`knee${S}`]: { parent: `leg${S}`, at: [0, -0.34, 0] },
    [`foot${S}`]: { parent: `knee${S}`, at: [0, -0.3, 0] },
  }) as Record<Exclude<Bone, Trunk>, Joint<Bone>>;

export const JOINTS: Record<Bone, Joint<Bone>> = {
  hips: { at: [0, HIPS, 0] },
  chest: { parent: "hips", at: [0, WAIST - HIPS, 0] },
  head: { parent: "chest", at: [0, 0.56 - WAIST, 0] },
  ...mirrored("L", -1),
  ...mirrored("R", 1),
};
