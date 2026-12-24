import * as THREE from "three";
import type { LandmarkName } from "../content";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat, tube } from "./props";

const cream = () => mat("#fff6ea", 0.5);
const leaf = () => mat("#3f9a4c", 0.6, 0, THREE.DoubleSide);

/** Nửa quả bổ đôi, mặt cắt hướng về +Z. */
function makeHalf(r: number, skin: THREE.Material, rim: THREE.Material, flesh: THREE.Material, tall = 1) {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(r, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), skin).rotation.x = -Math.PI / 2;
  add(g, new THREE.CircleGeometry(r, 44), rim, 0, 0, 0.002);
  add(g, new THREE.CircleGeometry(r * 0.87, 44), flesh, 0, 0, 0.01);
  g.scale.y = tall;
  return g;
}

/** Thanh long ruột trắng: một quả nguyên và nửa quả bổ đôi. */
function dragonfruit() {
  const g = new THREE.Group();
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
  fruit.position.set(-0.4, 0, -0.28);
  fruit.rotation.z = 0.1;
  g.add(fruit);
  const half = makeHalf(0.52, pink, mat("#ff6fae", 0.45), mat("#fffaf7", 0.4), 1.16);
  const seed = mat("#241a2c", 0.4);
  // Hạt rải đều theo góc vàng
  for (let i = 1; i < 60; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt(i / 60) * 0.41;
    add(half, new THREE.SphereGeometry(0.017, 6, 5), seed, Math.cos(a) * r, Math.sin(a) * r, 0.014);
  }
  half.position.set(0.48, 0.62, 0.5);
  half.rotation.set(-0.22, -0.08, -0.12);
  g.add(half);
  return g;
}

/** Măng cụt: hai quả nguyên và một quả tách vỏ thấy múi trắng. */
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
    fruit.rotation.z = lean;
    g.add(fruit);
  };
  makeWhole(-0.5, 0.56, -0.2, 0.62, 0.16);
  makeWhole(0.55, 0.47, -0.42, 0.52, -0.22);
  const open = makeHalf(0.55, skin, mat("#a8436f", 0.6), mat("#d8748f", 0.6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const clove = add(
      open,
      new THREE.SphereGeometry(0.19, 22, 16),
      mat("#fffdf8", 0.3),
      Math.cos(a) * 0.235,
      Math.sin(a) * 0.235,
      0.03,
    );
    clove.scale.set(1.1, i % 3 ? 0.66 : 0.8, 0.8);
    clove.rotation.z = a;
  }
  open.position.set(0.2, 0.55, 0.62);
  open.rotation.set(-0.35, 0.05, 0);
  g.add(open);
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
  // Nối liền hai mép ảnh: sọc đầu và sọc cuối trùng nhau
  const melon = add(
    g,
    new THREE.SphereGeometry(0.72, 48, 32),
    new THREE.MeshStandardMaterial({ map: skin, roughness: 0.35 }),
    -0.42,
    0.68,
    -0.35,
  );
  melon.scale.y = 0.94;
  melon.rotation.set(0.25, 0.4, 0.3);
  tube(g, [-0.6, 1.3, -0.24], [-0.72, 1.52, -0.18], 0.035, leaf());
  // Miếng dưa hình nửa vành, dựng trên lớp vỏ cong
  const slice = new THREE.Group();
  const layer = (outer: number, inner: number, depth: number, m: THREE.Material) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, outer, Math.PI, Math.PI * 2, false);
    if (inner) s.absarc(0, 0, inner, Math.PI * 2, Math.PI, true);
    s.closePath();
    const geometry = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
    add(slice, geometry, m, 0, 0, -depth / 2);
  };
  layer(0.95, 0.87, 0.36, mat("#2f8a44", 0.4));
  layer(0.87, 0.79, 0.35, mat("#e9f7d2", 0.5));
  layer(0.79, 0, 0.34, mat("#ff4a5e", 0.4));
  const seed = mat("#2a1420", 0.3);
  for (const side of [-1, 1])
    for (const [r, n] of [
      [0.6, 6],
      [0.34, 3],
    ])
      for (let i = 0; i < n; i++) {
        const a = Math.PI + ((i + 0.5) / n) * Math.PI;
        const s = add(slice, new THREE.SphereGeometry(0.05, 12, 10), seed, Math.cos(a) * r, Math.sin(a) * r, side * 0.17);
        s.scale.set(0.62, 1, 0.4);
        s.rotation.z = a + Math.PI / 2;
      }
  slice.position.set(0.4, 0.96, 0.5);
  slice.rotation.set(-0.12, -0.12, 0.16);
  g.add(slice);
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
  // Quả cam bên cạnh, thêm nửa quả bổ đôi
  const peel = mat("#ff8a24", 0.5);
  add(g, new THREE.SphereGeometry(0.36, 32, 24), peel, 0.6, 0.35, -0.02).scale.y = 0.95;
  add(g, new THREE.ConeGeometry(0.07, 0.26, 6), leaf(), 0.68, 0.74, -0.02).rotation.z = -1.1;
  const half = new THREE.Group();
  add(half, new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), peel).rotation.x = -Math.PI / 2;
  add(half, new THREE.CircleGeometry(0.32, 36), cream(), 0, 0, 0.002);
  for (let i = 0; i < 9; i++) {
    const wedge = new THREE.CircleGeometry(0.255, 6, (i / 9) * Math.PI * 2 + 0.05, (Math.PI * 2) / 9 - 0.1);
    add(half, wedge, mat("#ffa53d", 0.3), 0, 0, 0.012);
  }
  half.rotation.set(-0.35, 0.1, 0);
  half.position.set(0.42, 0.34, 0.62);
  g.add(half);
  return g;
}

/** Trái cây trên Mặt Trăng: đáy ở y = 0, cao khoảng 1,5 tới 2 đơn vị, mặt trước hướng về +Z. */
export const makeLandmark: Record<LandmarkName, () => THREE.Group> = {
  dragonfruit: () => mergeRigid(dragonfruit()),
  watermelon: () => mergeRigid(watermelon()),
  mangosteen: () => mergeRigid(mangosteen()),
  pineapple: () => mergeRigid(pineapple()),
};
