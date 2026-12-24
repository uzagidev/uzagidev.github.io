import * as THREE from "three";
import type { LandmarkName } from "../content";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat, tube } from "./props";

const leaf = () => mat("#3f9a4c", 0.6, 0, THREE.DoubleSide);

/** Hai quả thanh long, một lớn một nhỏ. */
function makeDragonfruit() {
  const pink = mat("#ff3d8b", 0.42);
  const tip = mat("#8fd14f", 0.55, 0, THREE.DoubleSide);
  const fruit = new THREE.Group();
  add(fruit, new THREE.SphereGeometry(0.6, 40, 28), pink, 0, 0.76, 0).scale.y = 1.24;
  // Tai quả: gốc hồng, chóp xanh, so le theo từng vòng và cong ra ngoài
  for (let row = 0; row < 5; row++) {
    const phi = 0.55 + row * 0.5;
    const r = Math.cos(phi - Math.PI / 2) * 0.58;
    const y = 0.76 - Math.sin(phi - Math.PI / 2) * 0.72;
    for (let i = 0; i < 6; i++) {
      const a = ((i + (row % 2) / 2) / 6) * Math.PI * 2;
      const holder = new THREE.Group();
      holder.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      holder.rotation.y = -a;
      const scale = new THREE.Group();
      scale.rotation.z = -0.62;
      add(scale, new THREE.ConeGeometry(0.15, 0.36, 10), pink, 0, 0.1, 0).scale.x = 0.45;
      add(scale, new THREE.ConeGeometry(0.075, 0.2, 10), tip, 0, 0.24, 0).scale.x = 0.55;
      holder.add(scale);
      fruit.add(holder);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = add(fruit, new THREE.ConeGeometry(0.075, 0.5, 8), tip, Math.cos(a) * 0.12, 1.62, Math.sin(a) * 0.12);
    blade.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
  }
  return fruit;
}

function dragonfruit() {
  const g = new THREE.Group();
  const big = makeDragonfruit();
  big.position.set(-0.42, 0, -0.2);
  big.rotation.z = 0.12;
  const small = makeDragonfruit();
  small.scale.setScalar(0.76);
  small.position.set(0.6, 0, 0.3);
  small.rotation.set(0.12, 0.5, -0.2);
  g.add(big, small);
  return g;
}

/** Ba quả măng cụt. */
function mangosteen() {
  const g = new THREE.Group();
  const skin = mat("#7a2a78", 0.38);
  const makeWhole = (x: number, y: number, z: number, r: number, lean: number) => {
    const fruit = new THREE.Group();
    add(fruit, new THREE.SphereGeometry(r, 40, 28), skin).scale.y = 0.9;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const sepal = add(fruit, new THREE.SphereGeometry(r * 0.42, 20, 12), mat("#86c65a", 0.6));
      sepal.scale.set(1, 0.22, 0.85);
      sepal.position.set(Math.cos(a) * r * 0.42, r * 0.84, Math.sin(a) * r * 0.42);
      sepal.rotation.set(0, -a, -0.35, "YXZ");
    }
    tube(fruit, [0, r * 0.85, 0], [0.03, r * 1.32, 0], r * 0.09, mat("#6b8f3f", 0.7));
    fruit.position.set(x, y, z);
    fruit.rotation.set(0.3, 0, lean);
    g.add(fruit);
  };
  makeWhole(-0.5, 0.56, -0.2, 0.62, 0.16);
  makeWhole(0.55, 0.47, -0.42, 0.52, -0.22);
  makeWhole(0.12, 0.46, 0.62, 0.5, -0.08);
  return g;
}

function watermelon() {
  const g = new THREE.Group();
  const skin = canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = "#58b14e";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#1d6434";
    ctx.lineJoin = "round";
    for (let i = 0; i <= 10; i++) {
      ctx.lineWidth = 17;
      ctx.beginPath();
      for (let y = 0; y <= 256; y += 8) ctx.lineTo(i * 51.2 + Math.sin(y * 0.16 + i * 2) * 5 + Math.sin(y * 0.41 + i) * 3, y);
      ctx.stroke();
    }
  });
  const rind = new THREE.MeshStandardMaterial({ map: skin, roughness: 0.35 });
  const makeMelon = (x: number, z: number, r: number, turn: number, lean: number) => {
    const melon = new THREE.Group();
    add(melon, new THREE.SphereGeometry(r, 48, 32), rind).scale.y = 0.94;
    tube(melon, [0, r * 0.9, 0], [r * 0.08, r * 1.14, 0], r * 0.05, leaf());
    tube(melon, [r * 0.08, r * 1.14, 0], [r * 0.24, r * 1.22, 0], r * 0.04, leaf());
    melon.position.set(x, r * 0.94, z);
    melon.rotation.set(0.3, turn, lean, "YXZ");
    g.add(melon);
  };
  makeMelon(-0.38, -0.2, 0.8, 0.4, 0.2);
  makeMelon(0.66, 0.34, 0.52, 1.3, -0.25);
  return g;
}

function pineapple() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  const flesh = mat("#e8982e", 0.55);
  const eye = mat("#ffc451", 0.5);
  const radius = (y: number) => 0.56 * Math.sqrt(Math.max(0, 1 - ((y - 0.72) / 0.78) ** 2)) ** 0.75;
  const ball = add(body, new THREE.SphereGeometry(1, 40, 28), flesh, 0, 0.72, 0);
  ball.scale.set(0.54, 0.74, 0.54);
  // Mắt thơm xếp so le
  for (let row = 0; row < 9; row++) {
    const y = 0.14 + row * 0.145;
    const r = radius(y);
    for (let i = 0; i < 12; i++) {
      const a = ((i + (row % 2) / 2) / 12) * Math.PI * 2;
      const knob = add(body, new THREE.OctahedronGeometry(0.125, 0), eye, Math.cos(a) * r * 0.95, y, Math.sin(a) * r * 0.95);
      knob.scale.set(r / 0.56, 0.78, 0.55);
      knob.rotation.y = Math.PI / 2 - a;
    }
  }
  // Chùm lá
  for (let ring = 0; ring < 4; ring++)
    for (let i = 0; i < 7; i++) {
      const a = ((i + ring * 0.5) / 7) * Math.PI * 2;
      const lean = 0.95 - ring * 0.27;
      const long = 0.5 + ring * 0.12;
      const holder = new THREE.Group();
      holder.position.set(0, 1.38, 0);
      holder.rotation.set(0, -a, 0);
      const blade = add(holder, new THREE.ConeGeometry(0.1, long, 5), ring % 2 ? mat("#5dbb62", 0.6) : leaf());
      blade.scale.z = 0.9;
      blade.rotation.z = -lean;
      blade.position.set(0.05 + (Math.sin(lean) * long) / 2, (Math.cos(lean) * long) / 2, 0);
      body.add(holder);
    }
  body.position.set(-0.28, 0, -0.1);
  body.rotation.z = 0.06;
  g.add(body);
  // Hai quả cam bên cạnh
  const peel = mat("#ff8a24", 0.5);
  for (const [x, z, r] of [
    [0.6, -0.04, 0.37],
    [0.36, 0.58, 0.33],
  ]) {
    const orange = new THREE.Group();
    add(orange, new THREE.SphereGeometry(r, 32, 24), peel).scale.y = 0.95;
    add(orange, new THREE.ConeGeometry(0.07, 0.26, 6), leaf(), 0.09, r + 0.03, 0).rotation.z = -1.1;
    orange.position.set(x, r * 0.95, z);
    g.add(orange);
  }
  return g;
}

/** Cho từng trái một khớp riêng ở giữa thân, để mỗi trái trôi và xoay độc lập. */
function loosen(cluster: THREE.Group) {
  const fruits = [...cluster.children] as THREE.Group[];
  for (const fruit of fruits) {
    mergeRigid(fruit);
    const pivot = new THREE.Group();
    new THREE.Box3().setFromObject(fruit).getCenter(pivot.position);
    fruit.position.sub(pivot.position);
    pivot.add(fruit);
    cluster.add(pivot);
  }
  return cluster;
}

/** Trái cây trên Mặt Trăng: mỗi con trực tiếp của nhóm là một trái, cả cụm cao khoảng 1,5 tới 2 đơn vị. */
export const makeLandmark: Record<LandmarkName, () => THREE.Group> = {
  dragonfruit: () => loosen(dragonfruit()),
  watermelon: () => loosen(watermelon()),
  mangosteen: () => loosen(mangosteen()),
  pineapple: () => loosen(pineapple()),
};
