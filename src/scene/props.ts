import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LOGO_HEAD, LOGO_VISOR } from "../logo";
import { mergeRigid } from "./merge";

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** Dùng chung vật liệu giống nhau để gộp mesh được. */
export function mat(color: string, roughness = 0.6, metalness = 0, side: THREE.Side = THREE.FrontSide) {
  const key = [color, roughness, metalness, side].join();
  let m = materials.get(key);
  if (!m) materials.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side })));
  return m;
}

export function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Hình trụ nối hai điểm. */
export function tube(parent: THREE.Object3D, a: number[], b: number[], r: number, m: THREE.Material) {
  const from = new THREE.Vector3().fromArray(a);
  const to = new THREE.Vector3().fromArray(b);
  const dir = to.clone().sub(from);
  const mesh = add(parent, new THREE.CylinderGeometry(r, r, dir.length(), 10), m);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Cờ Việt Nam: tỉ lệ 3:2, bán kính ngôi sao bằng 1/5 chiều dài cờ. */
export function vietnamFlag() {
  return canvasTexture(384, 256, (ctx) => {
    ctx.fillStyle = "#da251d";
    ctx.fillRect(0, 0, 384, 256);
    ctx.fillStyle = "#ffff00";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const radius = (384 / 5) * (i % 2 ? 0.382 : 1);
      ctx.lineTo(192 + Math.cos(angle) * radius, 128 + Math.sin(angle) * radius);
    }
    ctx.fill();
  });
}

/** Logo neon, vẽ quanh tâm (x, y) với cạnh khung là size. */
export function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 64, size / 64);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [path, glow, tube, core] of [
    [LOGO_HEAD, "#8b46ff", "#a973ff", "#fbf6ff"],
    [LOGO_VISOR, "#ff9a2e", "#ffb454", "#fff6e4"],
  ]) {
    const line = new Path2D(path);
    ctx.shadowColor = glow;
    ctx.shadowBlur = size * 0.12;
    ctx.strokeStyle = tube;
    ctx.lineWidth = 5.4;
    ctx.stroke(line);
    ctx.stroke(line);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = core;
    ctx.lineWidth = 2.2;
    ctx.stroke(line);
  }
  ctx.restore();
}

function keyboardHalf(side: 1 | -1) {
  const half = new THREE.Group();
  add(half, new RoundedBoxGeometry(1.5, 1.15, 0.12, 3, 0.05), mat("#2a2540", 0.45, 0.2));
  const key = new RoundedBoxGeometry(0.19, 0.19, 0.12, 2, 0.035);
  const colors = ["#f1ebe2", "#8b5cff", "#ff8a5c"].map((c) => new THREE.Color(c));
  const keys = new THREE.InstancedMesh(key, mat("#ffffff", 0.5), 28);
  const stagger = [0, 0.03, 0.09, 0.12, 0.08, 0.04];
  const m = new THREE.Matrix4();
  let n = 0;
  for (let c = 0; c < 6; c++)
    for (let r = 0; r < 4; r++) {
      m.makeTranslation(side * (c * 0.225 - 0.58), 0.34 - r * 0.225 + stagger[c] - 0.02, 0.1);
      keys.setMatrixAt(n, m);
      keys.setColorAt(n++, colors[c === 0 ? 1 : 0]);
    }
  for (let i = 0; i < 4; i++) {
    m.makeTranslation(side * (i * 0.225 - 0.13), -0.5, 0.1);
    keys.setMatrixAt(n, m);
    keys.setColorAt(n++, colors[i === 3 ? 2 : 0]);
  }
  half.add(keys);
  const knob = add(half, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 24), mat("#ffb454", 0.35, 0.15), side * -0.5, -0.5, 0.12);
  knob.rotation.x = Math.PI / 2;
  return half;
}

function keyboard() {
  const g = new THREE.Group();
  const left = keyboardHalf(-1);
  const right = keyboardHalf(1);
  left.position.x = -0.9;
  right.position.x = 0.9;
  left.rotation.z = 0.16;
  right.rotation.z = -0.16;
  left.rotation.y = 0.2;
  right.rotation.y = -0.2;
  g.add(left, right);
  return g;
}

function laptop() {
  const g = new THREE.Group();
  const shell = mat("#b9b4cc", 0.35, 0.6);
  add(g, new RoundedBoxGeometry(2, 0.1, 1.35, 3, 0.04), shell);
  add(g, new THREE.BoxGeometry(1.75, 0.01, 0.62), mat("#2a2540"), 0, 0.055, -0.2);
  add(g, new THREE.BoxGeometry(0.6, 0.01, 0.36), mat("#9c96b4", 0.3, 0.5), 0, 0.055, 0.38);
  const lid = new THREE.Group();
  lid.position.set(0, 0.04, -0.66);
  lid.rotation.x = -0.32;
  add(lid, new RoundedBoxGeometry(2, 1.3, 0.07, 3, 0.03), shell, 0, 0.65, 0);
  const screen = canvasTexture(512, 320, (ctx) => {
    ctx.fillStyle = "#1a1238";
    ctx.fillRect(0, 0, 512, 320);
    const rows = [
      [0, 150],
      [1, 210],
      [2, 120],
      [2, 180],
      [1, 90],
      [0, 60],
    ];
    rows.forEach(([indent, w], i) => {
      ctx.fillStyle = ["#ff8a5c", "#a78bff", "#6fe0c8", "#ffb454", "#a78bff", "#ff8a5c"][i];
      ctx.beginPath();
      ctx.roundRect(36 + indent * 30, 44 + i * 40, w, 16, 8);
      ctx.fill();
    });
    drawLogo(ctx, 400, 160, 170);
  });
  add(lid, new THREE.PlaneGeometry(1.84, 1.14), new THREE.MeshBasicMaterial({ map: screen }), 0, 0.65, 0.037);
  g.add(lid);
  return g;
}

function bike() {
  const g = new THREE.Group();
  const frame = mat("#ff7a59", 0.35, 0.2);
  const dark = mat("#231d38", 0.7);
  const metal = mat("#d9d5e6", 0.25, 0.8);
  for (const x of [-0.75, 0.75]) {
    add(g, new THREE.TorusGeometry(0.5, 0.05, 10, 40), dark, x, 0.5, 0);
    add(g, new THREE.TorusGeometry(0.45, 0.018, 6, 40), metal, x, 0.5, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      const dx = Math.cos(a) * 0.45;
      const dy = Math.sin(a) * 0.45;
      tube(g, [x - dx, 0.5 - dy, 0], [x + dx, 0.5 + dy, 0], 0.007, metal);
    }
  }
  const [rear, crank, seat, head, front] = [
    [-0.75, 0.5, 0],
    [-0.1, 0.45, 0],
    [-0.3, 1.15, 0],
    [0.5, 1.15, 0],
    [0.75, 0.5, 0],
  ];
  tube(g, rear, crank, 0.035, frame);
  tube(g, rear, seat, 0.03, frame);
  tube(g, crank, seat, 0.045, frame);
  tube(g, seat, head, 0.045, frame);
  tube(g, crank, head, 0.045, frame);
  tube(g, front, [0.43, 1.35, 0], 0.035, frame);
  tube(g, [0.43, 1.35, -0.28], [0.43, 1.35, 0.28], 0.028, metal);
  tube(g, seat, [-0.35, 1.32, 0], 0.025, metal);
  add(g, new RoundedBoxGeometry(0.36, 0.09, 0.18, 3, 0.04), dark, -0.35, 1.35, 0);
  const ring = add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.04, 24), metal, -0.1, 0.45, 0.06);
  ring.rotation.x = Math.PI / 2;
  // Giỏ xe
  add(g, new RoundedBoxGeometry(0.34, 0.26, 0.4, 2, 0.04), mat("#ffb454", 0.8), 0.72, 1.24, 0);
  return g;
}

function headphones() {
  const g = new THREE.Group();
  const violet = mat("#7f3dff", 0.4, 0.1);
  const shell = mat("#efeae3", 0.42, 0.1);
  const dark = mat("#231d38", 0.75);
  const metal = mat("#d9d5e6", 0.25, 0.8);
  const glow = new THREE.MeshBasicMaterial({ color: "#5cf0d2" });
  // Quai đeo: vỏ ngoài và lớp đệm bên trong
  const band = add(g, new THREE.TorusGeometry(0.72, 0.075, 14, 56, Math.PI), violet, 0, 0.92, 0);
  band.scale.z = 1.9;
  const cushion = add(g, new THREE.TorusGeometry(0.64, 0.06, 12, 48, Math.PI * 0.7), dark, 0, 0.92, 0);
  cushion.rotation.z = Math.PI * 0.15;
  cushion.scale.z = 1.8;
  for (const s of [-1, 1]) {
    tube(g, [s * 0.72, 0.95, 0], [s * 0.76, 0.5, 0], 0.045, metal);
    const cup = new THREE.Group();
    cup.position.set(s * 0.72, 0.46, 0);
    cup.rotation.set(0, 0, -s * (Math.PI / 2 - 0.1));
    // Trục y của chụp tai hướng ra ngoài
    add(cup, new THREE.CylinderGeometry(0.36, 0.42, 0.2, 40), shell, 0, 0.08, 0);
    add(cup, new THREE.CylinderGeometry(0.27, 0.36, 0.07, 40), violet, 0, 0.21, 0);
    add(cup, new THREE.TorusGeometry(0.29, 0.022, 10, 40), glow, 0, 0.225, 0).rotation.x = Math.PI / 2;
    const pad = add(cup, new THREE.TorusGeometry(0.29, 0.13, 14, 40), dark, 0, -0.1, 0);
    pad.rotation.x = Math.PI / 2;
    g.add(cup);
  }
  // Cần micro
  tube(g, [-0.8, 0.3, 0.3], [-0.52, 0.02, 0.72], 0.025, metal);
  add(g, new THREE.CapsuleGeometry(0.06, 0.1, 8, 16), dark, -0.47, -0.02, 0.77).rotation.z = 1.1;
  return g;
}

function mouse() {
  const g = new THREE.Group();
  const shell = mat("#efeae3", 0.42, 0.1);
  const dark = mat("#1d1730", 0.55);
  // Vỏ: nửa trên của khối tròn dẹt, phần đuôi gù hơn phần đầu
  const boxy = (v: number) => Math.sign(v) * Math.abs(v) ** 0.82;
  const shape = (geometry: THREE.BufferGeometry, grow = 1) => {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      p.setXYZ(
        i,
        boxy(p.getX(i)) * (0.42 + z * 0.03) * grow,
        Math.max(p.getY(i), 0) ** 0.8 * (0.33 + z * 0.06) * grow,
        boxy(z) * 0.68 * grow,
      );
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  add(g, shape(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), shell);
  // Hai nút bấm ốp lên nửa trước
  const violet = mat("#7f3dff", 0.4, 0.1, THREE.DoubleSide);
  for (const s of [-1, 1]) {
    const button = new THREE.PlaneGeometry(1, 1, 14, 14);
    const p = button.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = -0.12 - (p.getY(i) + 0.5) * 0.8;
      const x = s * THREE.MathUtils.lerp(0.045, Math.sqrt(1 - z * z) * 0.94, p.getX(i) + 0.5);
      p.setXYZ(i, x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z);
    }
    add(g, shape(button, 1.03), violet);
  }
  add(g, new THREE.CylinderGeometry(1, 0.94, 0.07, 48), dark, 0, -0.02, 0).scale.set(0.41, 1, 0.67);
  // Dải sáng quanh chân
  const strip = add(g, new THREE.TorusGeometry(1, 0.03, 8, 56), new THREE.MeshBasicMaterial({ color: "#a066ff" }), 0, 0.03, 0);
  strip.rotation.x = Math.PI / 2;
  strip.scale.set(0.42, 0.68, 1);
  const wheel = add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24), mat("#ffb454", 0.35, 0.15), 0, 0.25, -0.34);
  wheel.rotation.z = Math.PI / 2;
  return g;
}

function mug() {
  const g = new THREE.Group();
  const glaze = mat("#ffb454", 0.3, 0, THREE.DoubleSide);
  const profile = [
    [0, 0],
    [0.36, 0],
    [0.4, 0.05],
    [0.4, 0.85],
    [0.35, 0.85],
    [0.34, 0.1],
    [0, 0.08],
  ];
  add(
    g,
    new THREE.LatheGeometry(
      profile.map(([x, y]) => new THREE.Vector2(x, y)),
      40,
    ),
    glaze,
  );
  const handle = add(g, new THREE.TorusGeometry(0.22, 0.055, 10, 24, Math.PI), glaze, 0.39, 0.43, 0);
  handle.rotation.z = -Math.PI / 2;
  // Không trọng lực nên cà phê trôi ra thành giọt
  const coffee = mat("#5a2e1c", 0.12);
  [
    [0.05, 1.05, 0, 0.21],
    [0.28, 1.42, 0.1, 0.12],
    [-0.1, 1.6, -0.06, 0.075],
    [0.18, 1.82, 0, 0.05],
  ].forEach(([x, y, z, r]) => add(g, new THREE.SphereGeometry(r, 24, 16), coffee, x, y, z));
  return g;
}

export const makeProp = {
  keyboard: () => mergeRigid(keyboard()),
  laptop: () => mergeRigid(laptop()),
  bike: () => mergeRigid(bike()),
  headphones: () => mergeRigid(headphones()),
  mouse: () => mergeRigid(mouse()),
  mug: () => mergeRigid(mug()),
};
