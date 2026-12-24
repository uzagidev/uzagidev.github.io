import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { LandmarkName } from "../content";
import { mergeRigid } from "./merge";
import { add, mat, tube, vietnamFlag } from "./props";

const suit = () => mat("#f1ebe2", 0.5);
const violet = () => mat("#7f3dff", 0.4, 0.1);
const dark = () => mat("#2a2540", 0.45, 0.2);
const metal = () => mat("#c9c4dc", 0.3, 0.6);
const gold = () => mat("#ffb454", 0.32, 0.35);

/** Tàu đổ bộ: thân dưới bọc lá vàng, khoang lái phía trên, bốn chân. */
function lander() {
  const g = new THREE.Group();
  const foil = add(g, new THREE.CylinderGeometry(0.62, 0.68, 0.42, 8), gold(), 0, 0.78, 0);
  foil.rotation.y = Math.PI / 8;
  const deck = add(g, new THREE.CylinderGeometry(0.66, 0.66, 0.06, 8), dark(), 0, 1.01, 0);
  deck.rotation.y = Math.PI / 8;
  add(g, new THREE.CylinderGeometry(0.14, 0.3, 0.26, 24), dark(), 0, 0.46, 0);
  // Khoang lái
  add(g, new RoundedBoxGeometry(0.86, 0.66, 0.76, 4, 0.18), suit(), 0, 1.36, 0);
  add(g, new RoundedBoxGeometry(0.9, 0.09, 0.8, 3, 0.04), violet(), 0, 1.2, 0);
  add(g, new THREE.CylinderGeometry(0.2, 0.24, 0.14, 24), metal(), 0, 1.74, 0);
  for (const s of [-1, 1]) {
    const pane = add(g, new RoundedBoxGeometry(0.24, 0.2, 0.05, 3, 0.04), new THREE.MeshBasicMaterial({ color: "#ffdf9e" }));
    pane.position.set(s * 0.19, 1.44, 0.37);
    add(g, new THREE.SphereGeometry(0.14, 18, 14), metal(), s * 0.5, 1.36, 0);
  }
  // Chảo ăng-ten
  tube(g, [0.26, 1.68, -0.1], [0.44, 1.98, -0.1], 0.022, metal());
  const dish = add(g, new THREE.SphereGeometry(0.19, 22, 10, 0, Math.PI * 2, 0, 1.1), mat("#d9d5e6", 0.4, 0.4, THREE.DoubleSide));
  dish.position.set(0.52, 2.02, 0);
  dish.rotation.set(-1.9, 0, 0.5);
  // Chân xoè và bàn đạp
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    tube(g, [x * 0.58, 0.92, z * 0.58], [x * 1.06, 0.06, z * 1.06], 0.045, metal());
    tube(g, [x * 0.52, 0.62, z * 0.52], [x * 0.9, 0.34, z * 0.9], 0.03, metal());
    add(g, new THREE.CylinderGeometry(0.17, 0.2, 0.06, 22), gold(), x * 1.08, 0.03, z * 1.08);
  }
  // Thang phía trước
  for (const s of [-0.1, 0.1]) tube(g, [s, 0.94, 0.62], [s, 0.16, 0.82], 0.018, metal());
  for (let i = 0; i < 4; i++)
    tube(g, [-0.1, 0.8 - i * 0.18, 0.656 + i * 0.046], [0.1, 0.8 - i * 0.18, 0.656 + i * 0.046], 0.016, metal());
  return g;
}

/** Lá cờ có thanh ngang giữ phía trên, vì trên Mặt Trăng không có gió. */
function flag() {
  const g = new THREE.Group();
  tube(g, [-0.72, 0, 0], [-0.72, 2.15, 0], 0.035, metal());
  tube(g, [-0.72, 2.08, 0], [0.86, 2.08, 0], 0.022, metal());
  add(g, new THREE.SphereGeometry(0.07, 18, 14), gold(), -0.72, 2.18, 0);
  const cloth = new THREE.PlaneGeometry(1.5, 1, 30, 8);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    // Nếp gấp còn lại từ lúc cuộn trong khoang
    p.setZ(i, Math.sin(x * 6.4 + p.getY(i) * 0.9) * 0.055 * (0.5 - p.getY(i) * 0.5));
  }
  cloth.computeVertexNormals();
  add(g, cloth, new THREE.MeshStandardMaterial({ map: vietnamFlag(), roughness: 0.75, side: THREE.DoubleSide }), 0.06, 1.56, 0);
  // Ụ đá giữ chân cột
  for (const [x, z, r] of [
    [-0.72, 0.02, 0.2],
    [-0.5, 0.1, 0.13],
    [-0.93, 0.08, 0.12],
  ])
    add(g, new THREE.IcosahedronGeometry(r, 1), mat("#8f8a98", 0.95), x, r * 0.35, z).scale.y = 0.65;
  return g;
}

function telescope() {
  const g = new THREE.Group();
  const top = [0, 1.12, 0];
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const foot = [Math.cos(a) * 0.62, 0.03, Math.sin(a) * 0.62];
    tube(g, top, foot, 0.045, dark());
    add(g, new THREE.SphereGeometry(0.07, 16, 12), gold(), foot[0], foot[1] + 0.02, foot[2]);
  }
  add(g, new THREE.CylinderGeometry(0.13, 0.17, 0.18, 24), metal(), 0, 1.16, 0);
  // Ống kính hướng chếch lên trời, trục dọc theo x
  const body = new THREE.Group();
  body.position.set(0, 1.42, 0);
  body.rotation.set(0, -0.5, 0.52);
  const ring = (x: number, r: number, w: number, m: THREE.Material) => {
    add(body, new THREE.CylinderGeometry(r, r, w, 36), m, x, 0, 0).rotation.z = Math.PI / 2;
  };
  ring(0.08, 0.23, 1.3, suit());
  ring(0.8, 0.29, 0.34, violet());
  ring(0.98, 0.31, 0.06, gold());
  ring(0.3, 0.245, 0.07, gold());
  ring(-0.35, 0.245, 0.07, violet());
  ring(-0.66, 0.14, 0.24, dark());
  ring(-0.82, 0.18, 0.1, metal());
  const lens = add(body, new THREE.CircleGeometry(0.265, 36), new THREE.MeshBasicMaterial({ color: "#8fd0ff" }), 1.015, 0, 0);
  lens.rotation.y = Math.PI / 2;
  // Ống ngắm nhỏ
  add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 18), dark(), -0.05, 0.32, 0).rotation.z = Math.PI / 2;
  g.add(body);
  return g;
}

/** Cối và chày của thỏ ngọc: bánh trong cối cũng có tai thỏ. */
function mortar() {
  const g = new THREE.Group();
  const wood = mat("#a8673f", 0.7, 0, THREE.DoubleSide);
  const band = mat("#6d3d27", 0.75);
  const rice = mat("#fff8ee", 0.55);
  const profile = [
    [0, 0],
    [0.5, 0],
    [0.54, 0.08],
    [0.4, 0.34],
    [0.44, 0.52],
    [0.7, 0.98],
    [0.7, 1.06],
    [0.58, 1.06],
    [0.42, 0.7],
    [0, 0.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(g, new THREE.LatheGeometry(profile, 40), wood, -0.25, 0, 0);
  add(g, new THREE.TorusGeometry(0.42, 0.045, 10, 40), band, -0.25, 0.4, 0).rotation.x = Math.PI / 2;
  add(g, new THREE.TorusGeometry(0.665, 0.03, 10, 44), band, -0.25, 0.92, 0).rotation.x = Math.PI / 2;
  // Bánh hình thỏ nhô lên khỏi miệng cối
  add(g, new THREE.SphereGeometry(0.52, 32, 22), rice, -0.25, 1.1, 0).scale.y = 0.72;
  for (const s of [-1, 1]) {
    const ear = add(g, new THREE.CapsuleGeometry(0.095, 0.32, 8, 18), rice, -0.25 + s * 0.19, 1.62, -0.05);
    ear.rotation.z = -s * 0.2;
    const inner = add(g, new THREE.CapsuleGeometry(0.045, 0.24, 6, 12), mat("#ff9dbb", 0.6), -0.25 + s * 0.19, 1.62, 0.025);
    inner.rotation.z = -s * 0.2;
    add(g, new THREE.SphereGeometry(0.042, 14, 10), dark(), -0.25 + s * 0.16, 1.2, 0.47);
    add(g, new THREE.SphereGeometry(0.06, 14, 10), mat("#ff9dbb", 0.6), -0.25 + s * 0.29, 1.12, 0.42).scale.z = 0.5;
  }
  // Chày dựng cạnh cối
  const mallet = new THREE.Group();
  add(mallet, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 14), mat("#d79a62", 0.65), 0, 0.72, 0);
  add(mallet, new THREE.CylinderGeometry(0.21, 0.21, 0.66, 28), wood, 0, 1.45, 0).rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    add(mallet, new THREE.CylinderGeometry(0.217, 0.217, 0.07, 28), violet(), s * 0.24, 1.45, 0).rotation.z = Math.PI / 2;
  mallet.position.set(0.78, 0.02, 0.05);
  mallet.rotation.z = 0.1;
  g.add(mallet);
  // Đĩa bánh đã nặn xong
  add(g, new THREE.CylinderGeometry(0.34, 0.24, 0.07, 30), violet(), 0.42, 0.05, 0.62);
  for (const [x, y, z] of [
    [0.29, 0.17, 0.58],
    [0.54, 0.17, 0.56],
    [0.42, 0.17, 0.76],
    [0.42, 0.34, 0.63],
  ])
    add(g, new THREE.SphereGeometry(0.125, 20, 14), y > 0.3 ? mat("#ff9dbb", 0.6) : rice, x, y, z).scale.y = 0.85;
  return g;
}

/** Vật cắm trên Mặt Trăng: đáy ở y = 0, cao khoảng 2 đơn vị, mặt trước hướng về +Z. */
export const makeLandmark: Record<LandmarkName, () => THREE.Group> = {
  lander: () => mergeRigid(lander()),
  flag: () => mergeRigid(flag()),
  telescope: () => mergeRigid(telescope()),
  mortar: () => mergeRigid(mortar()),
};
