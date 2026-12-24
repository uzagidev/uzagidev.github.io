import * as THREE from "three";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat, tube } from "./props";

const white = () => mat("#f1eef6", 0.5, 0.1, THREE.DoubleSide);
const silver = () => mat("#cfd3e2", 0.3, 0.6);
const dark = () => mat("#2a2838", 0.6, 0.2);
const foil = () => mat("#f0ab45", 0.3, 0.45);

let cells: THREE.MeshStandardMaterial | undefined;
/** Tấm pin mặt trời, dùng chung một ảnh cho mọi tàu. */
function solar(color = "#ffffff") {
  cells ??= new THREE.MeshStandardMaterial({
    roughness: 0.35,
    metalness: 0.25,
    side: THREE.DoubleSide,
    map: canvasTexture(256, 128, (ctx) => {
      ctx.fillStyle = "#c9b8ff";
      ctx.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 8; x++)
        for (let y = 0; y < 4; y++) {
          ctx.fillStyle = (x + y) % 2 ? "#2b3f9e" : "#3450bd";
          ctx.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
        }
    }),
  });
  if (color === "#ffffff") return cells;
  const tinted = cells.clone();
  tinted.color.set(color);
  return tinted;
}

/** Chảo ăng-ten mở về +Z. */
function dish(parent: THREE.Object3D, r: number, m: THREE.Material) {
  const profile = Array.from({ length: 13 }, (_, i) => new THREE.Vector2((i / 12) * r, (i / 12) ** 2 * r * 0.36));
  const bowl = add(parent, new THREE.LatheGeometry(profile, 48), m);
  bowl.rotation.x = Math.PI / 2;
  return bowl;
}

function hubble() {
  const g = new THREE.Group();
  const barrel = (r: number, long: number, x: number, m: THREE.Material) => {
    add(g, new THREE.CylinderGeometry(r, r, long, 40), m, x, 0, 0).rotation.z = Math.PI / 2;
  };
  const skin = mat("#cfd3e2", 0.3, 0.6, THREE.DoubleSide);
  add(g, new THREE.CylinderGeometry(0.36, 0.36, 1.35, 40, 1, true), skin, 0.55, 0, 0).rotation.z = Math.PI / 2;
  barrel(0.355, 0.05, 0.1, dark());
  barrel(0.47, 0.95, -0.55, mat("#dfe2ee", 0.35, 0.5));
  barrel(0.38, 0.12, -1.08, dark());
  for (const x of [-0.98, -0.55, -0.12]) barrel(0.485, 0.04, x, foil());
  for (const x of [0.4, 0.8, 1.2]) barrel(0.375, 0.03, x, white());
  // Nắp ống kính đang mở
  const door = add(g, new THREE.CylinderGeometry(0.37, 0.37, 0.03, 36), silver(), 1.36, 0.63, 0);
  door.rotation.z = -0.75;
  for (const s of [-1, 1]) {
    tube(g, [0.12, 0, s * 0.3], [0.12, 0, s * 0.72], 0.035, dark());
    const panel = add(g, new THREE.BoxGeometry(1.7, 0.025, 0.72), solar(), 0.12, 0, s * 1.1);
    panel.rotation.x = 0.15 * s;
    tube(g, [-0.2, s * 0.42, 0], [-0.2, s * 0.95, 0], 0.02, dark());
    const small = new THREE.Group();
    dish(small, 0.17, white());
    small.position.set(-0.2, s * 0.95, 0);
    small.rotation.x = -s * (Math.PI / 2);
    g.add(small);
  }
  return g;
}

/** Trạm vũ trụ quốc tế: giàn dài theo trục x, các khoang theo trục z. */
function station() {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(3.7, 0.12, 0.12), silver());
  for (let i = -9; i <= 9; i++) add(g, new THREE.BoxGeometry(0.03, 0.17, 0.17), white(), i * 0.2, 0, 0);
  const wing = solar("#ffcf96");
  for (const x of [-1.72, -1.24, 1.24, 1.72])
    for (const s of [-1, 1]) {
      tube(g, [x, 0, s * 0.05], [x, 0, s * 1.35], 0.018, white());
      for (const d of [-0.1, 0.1]) add(g, new THREE.BoxGeometry(0.17, 0.012, 1.05), wing, x + d, 0, s * 0.83);
    }
  const module = (z: number, r: number, long: number, m: THREE.Material) => {
    add(g, new THREE.CapsuleGeometry(r, long, 6, 24), m, 0, -0.18, z).rotation.x = Math.PI / 2;
  };
  module(0.3, 0.14, 0.5, white());
  module(-0.38, 0.13, 0.42, silver());
  module(-0.95, 0.11, 0.35, white());
  add(g, new THREE.CapsuleGeometry(0.12, 0.62, 6, 24), white(), 0, -0.18, 0.62).rotation.z = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(0.1, 0.07, 0.12, 20), dark(), 0, -0.36, 0.3);
  for (const s of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.42, 0.015, 0.16), solar(), s * 0.34, -0.18, -0.95);
    // Tấm tản nhiệt
    add(g, new THREE.BoxGeometry(0.2, 0.015, 0.72), white(), s * 0.55, -0.02, -0.42);
  }
  return g;
}

function sputnik() {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(0.5, 48, 32), mat("#e4e7f2", 0.16, 0.85));
  add(g, new THREE.TorusGeometry(0.502, 0.018, 8, 56), dark()).rotation.y = Math.PI / 2;
  for (const y of [-1, 1])
    for (const z of [-1, 1]) {
      const base = [0.3, y * 0.28, z * 0.28];
      add(g, new THREE.SphereGeometry(0.06, 16, 12), silver(), base[0], base[1], base[2]);
      tube(g, base, [-2.1, y * 0.95, z * 0.95], 0.016, silver());
    }
  return g;
}

/** James Webb: gương vàng 18 mảnh hướng về +Z, tấm chắn nắng năm lớp bên dưới. */
function webb() {
  const g = new THREE.Group();
  // Gương tự sáng nhẹ để vẫn ra màu vàng khi quay lưng về phía mặt trời
  const gold = new THREE.MeshStandardMaterial({ color: "#ffc24d", roughness: 0.25, metalness: 0.35, emissive: "#a35c00" });
  const hex = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 6);
  const mirror = new THREE.Group();
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2 || (!q && !r)) continue;
      const [x, y] = [q * 0.31, (r + q / 2) * 0.358];
      const tile = add(mirror, hex.clone(), gold, x, y, (x * x + y * y) * 0.12);
      tile.rotation.set(Math.PI / 2, 0, 0);
      tile.geometry.rotateY(Math.PI / 6);
    }
  hex.dispose();
  add(mirror, new THREE.CylinderGeometry(0.5, 0.4, 0.14, 6), dark(), 0, 0, -0.12).rotation.x = Math.PI / 2;
  add(mirror, new THREE.CylinderGeometry(0.09, 0.13, 0.2, 20), dark(), 0, 0, 0.1).rotation.x = Math.PI / 2;
  for (const [x, y] of [
    [0, 0.8],
    [-0.62, -0.5],
    [0.62, -0.5],
  ])
    tube(mirror, [x, y, 0.08], [0, 0, 1.15], 0.018, dark());
  add(mirror, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24), gold, 0, 0, 1.15).rotation.x = Math.PI / 2;
  mirror.position.y = 0.98;
  g.add(mirror);
  // Tấm chắn hình thoi dài, lớp dưới lớn hơn lớp trên
  const layers = ["#e6dcff", "#d9c8ff", "#c9b2ff", "#b79bff", "#ff9fc4"];
  layers.forEach((color, i) => {
    const w = 0.92 + i * 0.05;
    const s = new THREE.Shape();
    s.moveTo(0, 1.75 * w);
    s.lineTo(0.72 * w, 0.75 * w);
    s.lineTo(0.95 * w, -0.35 * w);
    s.lineTo(0.3 * w, -1.45 * w);
    s.lineTo(-0.3 * w, -1.45 * w);
    s.lineTo(-0.95 * w, -0.35 * w);
    s.lineTo(-0.72 * w, 0.75 * w);
    s.closePath();
    const sheet = add(g, new THREE.ShapeGeometry(s), mat(color, 0.3, 0.35, THREE.DoubleSide), 0, -i * 0.065, 0);
    sheet.rotation.x = -Math.PI / 2;
  });
  tube(g, [0, 0, -0.1], [0, 0.6, -0.14], 0.07, dark());
  add(g, new THREE.BoxGeometry(0.5, 0.26, 0.5), foil(), 0, -0.45, 0);
  add(g, new THREE.BoxGeometry(0.5, 0.02, 0.9), solar(), 0, -0.5, -0.75).rotation.x = 0.25;
  return g;
}

/** Juno: thân lục giác, ba cánh pin dài như chong chóng. */
function juno() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.36, 6), foil()).rotation.x = Math.PI / 2;
  add(g, new THREE.BoxGeometry(0.34, 0.34, 0.24), silver(), 0, 0, 0.28);
  const bowl = new THREE.Group();
  dish(bowl, 0.46, white());
  bowl.position.z = 0.42;
  tube(bowl, [0, 0, 0], [0, 0, 0.3], 0.02, dark());
  g.add(bowl);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 3) * Math.PI * 2 + Math.PI / 2;
    for (let n = 0; n < 3; n++) add(arm, new THREE.BoxGeometry(0.56, 0.44, 0.025), solar(), 0.72 + n * 0.6, 0, 0);
    if (i === 0) {
      tube(arm, [1.9, 0, 0], [2.3, 0, 0], 0.03, silver());
      add(arm, new THREE.BoxGeometry(0.12, 0.12, 0.1), foil(), 2.3, 0, 0);
    }
    g.add(arm);
  }
  return g;
}

function voyager() {
  const g = new THREE.Group();
  const bowl = new THREE.Group();
  dish(bowl, 0.95, white());
  add(bowl, new THREE.TorusGeometry(0.95, 0.022, 8, 56), silver(), 0, 0, 0.342);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    tube(bowl, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.14], [0, 0, 0.72], 0.016, dark());
  }
  add(bowl, new THREE.CylinderGeometry(0.13, 0.1, 0.08, 24), dark(), 0, 0, 0.72).rotation.x = Math.PI / 2;
  add(bowl, new THREE.CylinderGeometry(0.06, 0.14, 0.2, 20), dark(), 0, 0, 0.1).rotation.x = Math.PI / 2;
  bowl.position.z = 0.2;
  g.add(bowl);
  add(g, new THREE.CylinderGeometry(0.46, 0.46, 0.3, 10), dark(), 0, 0, -0.02).rotation.x = Math.PI / 2;
  add(g, new THREE.SphereGeometry(0.2, 24, 16), foil(), 0, 0, -0.2);
  // Đĩa ghi vàng ở hông thân tàu
  const record = add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 36), mat("#ffcf5a", 0.18, 0.7), 0.14, -0.46, 0);
  record.rotation.z = 0.31;
  // Cần từ kế dạng giàn
  for (const [y, z] of [
    [0.05, 0.05],
    [0.05, -0.05],
    [-0.05, 0],
  ])
    tube(g, [0.4, y, z], [3.1, y + 0.55, z - 0.3], 0.011, silver());
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    const at = [0.4 + k * 2.7, k * 0.55, -k * 0.3];
    add(g, new THREE.OctahedronGeometry(0.055, 0), silver(), at[0], at[1], at[2]);
  }
  add(g, new THREE.BoxGeometry(0.12, 0.12, 0.12), foil(), 3.12, 0.55, -0.3);
  // Cần mang nguồn điện hạt nhân
  tube(g, [-0.4, -0.1, 0], [-0.9, -0.35, 0], 0.03, silver());
  for (let i = 0; i < 3; i++) {
    const pod = add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.3, 12), dark(), -1.02 - i * 0.29, -0.41 - i * 0.145, 0);
    pod.rotation.z = Math.PI / 2 + 0.464;
  }
  // Cần mang máy ảnh
  tube(g, [-0.36, 0.2, -0.05], [-1.35, 0.72, -0.15], 0.03, silver());
  add(g, new THREE.BoxGeometry(0.28, 0.22, 0.24), foil(), -1.42, 0.76, -0.15);
  for (const y of [0.68, 0.84])
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.4, 18), white(), -1.45, y, 0.08).rotation.x = Math.PI / 2;
  // Hai râu ăng-ten
  for (const s of [-1, 1]) tube(g, [s * 0.05, -0.42, -0.05], [s * 1.0, -1.7, -0.5], 0.012, silver());
  return g;
}

/** Tàu thật đã được phóng lên, dài khoảng 3 tới 4 đơn vị. */
export const makeCraft = {
  station: () => mergeRigid(station()),
  hubble: () => mergeRigid(hubble()),
  sputnik: () => mergeRigid(sputnik()),
  webb: () => mergeRigid(webb()),
  juno: () => mergeRigid(juno()),
  voyager: () => mergeRigid(voyager()),
};
