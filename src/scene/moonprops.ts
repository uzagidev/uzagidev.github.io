import * as THREE from "three";
import type { LandmarkName } from "../content";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat, tube } from "./props";

const cream = () => mat("#fff6ea", 0.5);
const leaf = () => mat("#3f9a4c", 0.6, 0, THREE.DoubleSide);
const plate = () => mat("#7f3dff", 0.35, 0.1);

function makePlate(parent: THREE.Object3D, r: number) {
  const profile = [
    [0, 0],
    [r * 0.62, 0],
    [r, 0.12],
    [r, 0.16],
    [r * 0.62, 0.06],
    [0, 0.06],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(parent, new THREE.LatheGeometry(profile, 48), plate());
}

/** Bánh trung thu viền răng cưa, mặt bánh hướng về +Z. */
function makeMooncake() {
  const g = new THREE.Group();
  const crust = mat("#eb9d47", 0.45);
  const raised = mat("#ffcb7d", 0.4);
  const outline = new THREE.Shape();
  for (let i = 0; i <= 144; i++) {
    const a = (i / 144) * Math.PI * 2;
    const r = 0.6 + Math.abs(Math.sin(a * 6)) * 0.07;
    if (i) outline.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else outline.moveTo(r, 0);
  }
  const body = new THREE.ExtrudeGeometry(outline, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.06,
    bevelSegments: 4,
  });
  add(g, body, crust, 0, 0, -0.15);
  add(g, new THREE.TorusGeometry(0.54, 0.028, 10, 60), raised, 0, 0, 0.215);
  // Hoa văn: bông hoa tám cánh
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = add(g, new THREE.TorusGeometry(0.1, 0.024, 8, 24), raised, Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.215);
    petal.rotation.z = a;
    petal.scale.set(1.35, 0.85, 1);
  }
  add(g, new THREE.SphereGeometry(0.12, 24, 16), raised, 0, 0, 0.2).scale.z = 0.45;
  return g;
}

function mooncakes() {
  const g = new THREE.Group();
  makePlate(g, 1.15);
  const lying = makeMooncake();
  lying.rotation.x = -Math.PI / 2;
  lying.position.set(-0.32, 0.28, -0.22);
  const upper = makeMooncake();
  upper.rotation.set(-Math.PI / 2, 0, 0.3);
  upper.position.set(-0.3, 0.7, -0.26);
  const front = makeMooncake();
  front.rotation.set(-0.3, 0.12, 0.1);
  front.position.set(0.32, 0.76, 0.42);
  g.add(lying, upper, front);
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

function makeStrawberry(size: number) {
  const g = new THREE.Group();
  const profile = [
    [0, 0],
    [0.1, 0.03],
    [0.26, 0.22],
    [0.34, 0.42],
    [0.3, 0.55],
    [0.14, 0.62],
    [0, 0.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(profile);
  add(g, new THREE.LatheGeometry(curve.getPoints(20), 28), mat("#f5304a", 0.3));
  const seed = mat("#ffd67a", 0.5);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++) {
      const a = ((i + row * 0.5) / 7) * Math.PI * 2;
      const r = [0.215, 0.3, 0.335][row];
      add(g, new THREE.SphereGeometry(0.022, 6, 5), seed, Math.cos(a) * r, [0.17, 0.3, 0.44][row], Math.sin(a) * r);
    }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = add(g, new THREE.ConeGeometry(0.07, 0.26, 6), leaf(), Math.cos(a) * 0.13, 0.63, Math.sin(a) * 0.13);
    blade.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35);
  }
  g.scale.setScalar(size);
  return g;
}

function cake() {
  const g = new THREE.Group();
  makePlate(g, 1.12);
  const sponge = mat("#f0b768", 0.8);
  const pink = mat("#ff86ad", 0.32);
  add(g, new THREE.CylinderGeometry(0.84, 0.84, 0.3, 56), sponge, 0, 0.22, 0);
  add(g, new THREE.CylinderGeometry(0.87, 0.87, 0.13, 56), cream(), 0, 0.42, 0);
  add(g, new THREE.CylinderGeometry(0.84, 0.84, 0.3, 56), sponge, 0, 0.62, 0);
  // Lớp kem hồng chảy xuống quanh mép
  add(g, new THREE.CylinderGeometry(0.85, 0.88, 0.14, 56), pink, 0, 0.82, 0);
  add(g, new THREE.TorusGeometry(0.82, 0.07, 12, 56), pink, 0, 0.85, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const long = 0.12 + ((i * 7) % 5) * 0.045;
    add(g, new THREE.CapsuleGeometry(0.075, long, 6, 14), pink, Math.cos(a) * 0.84, 0.79 - long / 2, Math.sin(a) * 0.84);
  }
  // Kem bắt bông và dâu xếp vòng, một quả lớn ở giữa
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.PI / 2;
    const [x, z] = [Math.cos(a) * 0.6, Math.sin(a) * 0.6];
    add(g, new THREE.SphereGeometry(0.17, 20, 14), cream(), x, 0.93, z).scale.y = 0.6;
    const berry = makeStrawberry(0.5);
    berry.rotation.x = Math.PI;
    berry.position.set(x, 1.3, z);
    g.add(berry);
  }
  add(g, new THREE.SphereGeometry(0.3, 24, 16), cream(), 0, 0.95, 0).scale.y = 0.6;
  const big = makeStrawberry(0.95);
  big.rotation.x = Math.PI;
  big.position.set(0, 1.68, 0);
  g.add(big);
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

/** Bánh và trái cây trên Mặt Trăng: đáy ở y = 0, cao khoảng 1,5 tới 2 đơn vị, mặt trước hướng về +Z. */
export const makeLandmark: Record<LandmarkName, () => THREE.Group> = {
  mooncakes: () => mergeRigid(mooncakes()),
  watermelon: () => mergeRigid(watermelon()),
  cake: () => mergeRigid(cake()),
  pineapple: () => mergeRigid(pineapple()),
};
