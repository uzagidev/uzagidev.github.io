import { breathe } from "../pace";
import { HELMET, makeHelmet } from "./helmet";
import { makeArm, makeLeg, SLEEVE } from "./limbs";
import { Puppet } from "./puppet";
import { ball, union, type Field } from "../sculpt";
import { JOINTS, SHOULDER, SIDES, SPLAY, type Bone } from "./skeleton";
import { makeBands, makeFlag, makeMonitor, makePack, makeTorso, TORSO } from "./torso";

function splayed(side: number, field: Field): Field {
  const c = Math.cos(SPLAY);
  const s = Math.sin(SPLAY) * side;
  return (x, y, z) => {
    const px = x - side * SHOULDER[0];
    const py = y - SHOULDER[1];
    return field(px * c + py * s, py * c - px * s, z - SHOULDER[2]);
  };
}

const BODY = union(
  TORSO,
  ball([0, 0.8, 0.01], HELMET),
  splayed(-1, SLEEVE),
  splayed(1, SLEEVE),
  ball([0, -0.04, -0.42], [0.4, 0.42, 0.17]),
  ball([-0.19, -1.34, 0.08], [0.18, 0.12, 0.28]),
  ball([0.19, -1.34, 0.08], [0.18, 0.12, 0.28]),
);

export async function sewSuit() {
  const doll = new Puppet<Bone>(JOINTS, BODY);
  for (const make of [makeTorso, makeBands, makeMonitor, makeFlag, makePack, makeHelmet]) {
    make(doll);
    await breathe();
  }
  for (const [S, side] of SIDES) {
    makeArm(doll, S, side);
    await breathe();
    makeLeg(doll, S);
    await breathe();
  }
  return { mesh: doll.sew(2.4), bones: doll.bones };
}
