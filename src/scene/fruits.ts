import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coat, type Finish } from "./clay";
import { ball, limb, ring, union, weave, type Field, type Point } from "./sculpt";

const { lerp, smoothstep } = THREE.MathUtils;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Part = [THREE.BufferGeometry, Finish];

const shine = (color: string | string[], rough = 0.36, shade?: Finish["shade"]): Finish => ({ color, rough, glow: 0.1, shade });
const GREENS = ["#3f9f5b", "#5cbb63", "#9bd970"];
const BARK = shine(["#6f8f45", "#a3b566"], 0.6);

function fuse(field: Field, parts: Part[]) {
  const merged = mergeGeometries(parts.map(([geometry, look]) => coat(geometry, look, field))).center();
  merged.computeBoundingSphere();
  return merged;
}

const globe = (rows: number, columns: number, at: (lat: number, angle: number) => [number, number]) =>
  weave(rows, columns, (row, column) => {
    const angle = ring(column, columns);
    const [r, y] = at((row / (rows - 1)) * Math.PI, angle);
    return [Math.cos(angle) * r, y, Math.sin(angle) * r];
  });

interface Blade {
  long: number;
  wide: number;
  thick: number;
  curl?: number;
  flick?: number;
  belly?: number;
  blunt?: number;
  fold?: number;
  rows?: number;
  columns?: number;
}

function blade({ long, wide, thick, curl = 0, flick = 0, belly = 0.4, blunt = 0.8, fold = 0, rows = 10, columns = 8 }: Blade) {
  const spine: { y: number; z: number; bend: number }[] = [];
  let y = 0;
  let z = 0;
  for (let row = 0; row < rows; row++) {
    const t = row / (rows - 1);
    const bend = curl * t + flick * t ** 3;
    spine.push({ y, z, bend });
    y += (Math.cos(bend) * long) / (rows - 1);
    z += (Math.sin(bend) * long) / (rows - 1);
  }
  return weave(rows, columns, (row, column) => {
    const t = row / (rows - 1);
    const swell =
      t < belly
        ? lerp(0.25, 1, Math.sin((t / belly) * (Math.PI / 2)))
        : Math.max(Math.cos(((t - belly) / (1 - belly)) * (Math.PI / 2)), 0) ** blunt;
    const angle = ring(column, columns);
    const side = Math.cos(angle) * wide * swell;
    const lift = Math.sin(angle) * thick * Math.sqrt(swell) + Math.abs(side) * fold;
    const { y, z, bend } = spine[row];
    return [side, y - Math.sin(bend) * lift, z + Math.cos(bend) * lift];
  });
}

const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();

function plant(geometry: THREE.BufferGeometry, at: THREE.Vector3, along: THREE.Vector3, out: THREE.Vector3, lean: number) {
  Z.copy(out).normalize();
  Y.copy(along).addScaledVector(Z, -along.dot(Z)).normalize();
  X.crossVectors(Y, Z);
  const turned = new THREE.Matrix4().makeBasis(X, Y, Z).multiply(new THREE.Matrix4().makeRotationX(lean));
  return geometry.applyMatrix4(turned.setPosition(at));
}

function around(count: number, twist: number, make: (angle: number, i: number) => THREE.BufferGeometry) {
  return Array.from({ length: count }, (_, i) => make(ring(i, count) + twist, i));
}

function stalk(points: Point[], thick: number, columns = 9) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = points.length * 3;
  const { normals, binormals } = path.computeFrenetFrames(steps);
  const p = new THREE.Vector3();
  return weave(steps + 3, columns, (row, column) => {
    const step = Math.min(Math.max(row - 1, 0), steps);
    const r = row === 0 || row === steps + 2 ? 0 : thick;
    const angle = ring(column, columns);
    path.getPoint(step / steps, p);
    p.addScaledVector(normals[step], -Math.cos(angle) * r).addScaledVector(binormals[step], Math.sin(angle) * r);
    return [p.x, p.y, p.z];
  });
}

function onEgg(lat: number, angle: number, wide: number, tall: number, sink = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const out = new THREE.Vector3((Math.sin(lat) * c) / wide, -Math.cos(lat) / tall, (Math.sin(lat) * s) / wide).normalize();
  const along = new THREE.Vector3(Math.cos(lat) * c * wide, Math.sin(lat) * tall, Math.cos(lat) * s * wide);
  const at = new THREE.Vector3(Math.sin(lat) * c * wide, -Math.cos(lat) * tall, Math.sin(lat) * s * wide);
  return { at: at.addScaledVector(out, -sink), along, out };
}

function dragonfruit() {
  const [wide, tall] = [0.56, 0.66];
  const field = ball([0, 0, 0], [wide, tall, wide]);
  const pink = "#ff4f93";
  const body = globe(22, 30, (lat) => [Math.sin(lat) * wide, -Math.cos(lat) * tall]);
  const parts: Part[] = [[body, shine(["#f0337f", pink, pink])]];
  const petal = shine([pink, "#ff6ea3", "#ffb59b", "#c8e27a", "#8ace5c"], 0.42);
  [
    [0.2, 5, 0.34, 0.17],
    [0.36, 6, 0.42, 0.2],
    [0.52, 6, 0.46, 0.2],
    [0.68, 6, 0.48, 0.18],
  ].forEach(([lat, count, long, half], tier) => {
    for (const leaf of around(count, tier * 0.55, (angle) => {
      const { at, along, out } = onEgg(lat * Math.PI, angle, wide, tall, 0.03);
      return plant(blade({ long, wide: half, thick: 0.045, curl: 0.35, flick: 0.75, belly: 0.12 }), at, along, out, 0.02);
    }))
      parts.push([leaf, petal]);
  });
  const crown = shine([pink, "#ff8f9c", "#d9df80", "#8fd05e", "#72c257"], 0.42);
  for (const [count, lat, long, lean, twist] of [
    [6, 0.83, 0.5, 0.1, 0.2],
    [5, 0.92, 0.56, 0.42, 0.6],
  ])
    for (const leaf of around(count, twist, (angle) => {
      const { at, along, out } = onEgg(lat * Math.PI, angle, wide, tall, 0.05);
      return plant(blade({ long, wide: 0.16, thick: 0.04, curl: 0.1, flick: 0.6, belly: 0.01 }), at, along, out, lean);
    }))
      parts.push([leaf, crown]);
  return fuse(field, parts);
}

const STRIPES = 9;

function watermelon() {
  const [wide, tall] = [0.66, 0.62];
  const field = ball([0, 0, 0], [wide, tall, wide]);
  const half = (lat: number, k: number, side: number) =>
    (0.15 + 0.05 * Math.sin(lat * 9 + k * 2.1 + side) + 0.024 * Math.sin(lat * 15 + k * 3.7 + side * 2)) *
    (1 - 0.35 * Math.cos(lat) ** 2);
  const middle = (lat: number, k: number) => ring(k, STRIPES) + 0.04 * Math.sin(lat * 5 + k * 1.9);
  const columns = STRIPES * 6;
  const rind = weave(44, columns, (row, column) => {
    const lat = (row / 43) * Math.PI;
    const k = Math.floor(column / 6);
    const edges = [
      middle(lat, k) - half(lat, k % STRIPES, -1),
      middle(lat, k) + half(lat, k % STRIPES, 1),
      middle(lat, k + 1) - half(lat, (k + 1) % STRIPES, -1),
    ];
    const j = column % 6;
    const angle = j < 3 ? lerp(edges[0], edges[1], j / 2) : lerp(edges[1], edges[2], (j - 3) / 2);
    const dent = 0.05 * smoothstep(Math.sin(lat), 0, 0.35);
    const r = Math.sin(lat) * wide * (1 + 0.012 * Math.cos(angle * STRIPES));
    return [Math.cos(angle) * r, -Math.cos(lat) * (tall - 0.05 + dent), Math.sin(angle) * r];
  });
  const skin = shine(["#b9e686", "#8fd06c", "#3d9d5b", "#2a7d4d"], 0.28, (u, v) =>
    Math.round(u * columns) % 6 < 3 ? 0.66 + 0.3 * v : 0.3 * (1 - v),
  );
  const stem = stalk(
    [
      [0, 0.52, 0],
      [0.01, 0.66, 0],
      [0.05, 0.76, 0.02],
      [0.13, 0.82, 0.05],
    ],
    0.038,
  );
  const curl: Point[] = Array.from({ length: 12 }, (_, i) => {
    const a = i * 0.95;
    const r = 0.07 * (1 - i / 16);
    return [0.06 + i * 0.028, 0.72 + Math.sin(a) * r, 0.05 + Math.cos(a) * r];
  });
  return fuse(field, [
    [rind, skin],
    [stem, BARK],
    [stalk(curl, 0.014, 5), shine("#8fc25a", 0.6)],
  ]);
}

function mangosteen() {
  const [wide, tall] = [0.56, 0.5];
  const field = union(ball([0, 0, 0], [wide, tall, wide]), ball([0, 0.46, 0], [0.4, 0.09, 0.4]));
  const body = globe(22, 32, (lat, angle) => [
    Math.sin(lat) ** 0.92 * wide * (1 + 0.012 * Math.cos(angle * 6)),
    -Math.cos(lat) * tall,
  ]);
  const parts: Part[] = [[body, shine(["#98468a", "#ad5a9c", "#c674b0"], 0.32)]];
  const sepal = shine(["#7fae52", "#a3cf6d", "#cfe59a"], 0.5);
  for (const leaf of around(4, 0.4, (angle, i) => {
    const { at, along, out } = onEgg(0.955 * Math.PI, angle, wide, tall, -0.03 - (i % 2) * 0.025);
    return plant(
      blade({ long: 0.46, wide: 0.26, thick: 0.045, curl: -0.95, flick: 0.85, belly: 0.5, blunt: 0.5, columns: 12 }),
      at,
      along.negate(),
      out,
      0.05,
    );
  }))
    parts.push([leaf, sepal]);
  parts.push([
    stalk(
      [
        [0, 0.46, 0],
        [0, 0.6, 0],
        [0.03, 0.72, 0],
      ],
      0.07,
      10,
    ),
    BARK,
  ]);
  for (const petal of around(6, 0, (angle) =>
    globe(6, 8, (lat) => [Math.sin(lat) * 0.062, -Math.cos(lat) * 0.026]).translate(
      Math.cos(angle) * 0.095,
      -tall - 0.002,
      Math.sin(angle) * 0.095,
    ),
  ))
    parts.push([petal, shine("#dcae92", 0.6)]);
  return fuse(field, parts);
}

function pineapple() {
  const [wide, tall] = [0.47, 0.62];
  const [across, down] = [8, 5];
  const field = ball([0, 0, 0], [wide, tall, wide]);
  const eye = (u: number, v: number) =>
    Math.sqrt(Math.abs(Math.sin((u * across + v * down) * Math.PI) * Math.sin((u * across - v * down) * Math.PI)));
  const body = globe(46, 72, (lat, angle) => {
    const puff = eye(angle / (Math.PI * 2), lat / Math.PI) * 0.075 * Math.sin(lat) ** 0.6;
    return [Math.sin(lat) ** 0.72 * wide + puff, -Math.cos(lat) * tall];
  });
  const parts: Part[] = [[body, shine(["#cf6f1f", "#ef9a2c", "#ffc247", "#ffdb74"], 0.4, eye)]];
  for (const [count, long, lean, curl, twist] of [
    [7, 0.42, 0.35, 0.5, 0],
    [7, 0.54, 0.75, 0.5, 0.45],
    [6, 0.62, 1.05, 0.45, 0.1],
    [4, 0.66, 1.35, 0.35, 0.5],
  ])
    for (const leaf of around(count, twist, (angle) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const at = new THREE.Vector3(c * 0.07, tall - 0.06, s * 0.07);
      return plant(
        blade({ long, wide: 0.085, thick: 0.022, curl: -curl * 0.4, flick: -curl, belly: 0.25, fold: 0.25, rows: 9, columns: 6 }),
        at,
        new THREE.Vector3(c, 0, s),
        new THREE.Vector3(0, 1, 0),
        lean,
      );
    }))
      parts.push([leaf, shine(GREENS, 0.5)]);
  return fuse(field, parts);
}

function orange() {
  const size = 0.5;
  const field = ball([0, 0, 0], [size, size * 0.95, size]);
  const body = globe(20, 30, (lat) => [
    Math.sin(lat) * size,
    -Math.cos(lat) * size * 0.95 - 0.07 * smoothstep(lat, Math.PI - 0.5, Math.PI),
  ]);
  const parts: Part[] = [[body, shine(["#ff8126", "#ff9434", "#ffab4b"], 0.42)]];
  for (const leaf of around(5, 0, (angle) =>
    plant(
      blade({ long: 0.12, wide: 0.05, thick: 0.02, curl: -0.4, belly: 0.3, rows: 6, columns: 6 }),
      new THREE.Vector3(Math.cos(angle) * 0.02, size * 0.88, Math.sin(angle) * 0.02),
      new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)),
      new THREE.Vector3(0, 1, 0),
      0.1,
    ),
  ))
    parts.push([leaf, shine("#5fa850", 0.55)]);
  parts.push([
    stalk(
      [
        [0, size * 0.86, 0],
        [0.01, size * 1.06, 0],
        [0.04, size * 1.22, 0.01],
      ],
      0.026,
    ),
    BARK,
  ]);
  parts.push([
    plant(
      blade({ long: 0.52, wide: 0.15, thick: 0.022, curl: -0.3, flick: -0.6, belly: 0.42, fold: 0.22, rows: 12, columns: 10 }),
      new THREE.Vector3(0.01, size * 1.04, 0),
      new THREE.Vector3(1, 0, 0.35),
      new THREE.Vector3(0, 1, 0),
      0.45,
    ),
    shine(GREENS, 0.45),
  ]);
  return fuse(field, parts);
}

function strawberry() {
  const wide = 0.44;
  const shape = (lat: number): [number, number] => [
    Math.sin(lat) * wide * (1 - 0.3 * Math.cos(lat)),
    -Math.cos(lat) * (lat < Math.PI / 2 ? 0.62 : 0.36),
  ];
  const field = union(ball([0, 0.02, 0], [0.45, 0.36, 0.45]), limb([0, 0, 0], 0.36, [0, -0.42, 0], 0.17));
  const parts: Part[] = [[globe(24, 30, shape), shine(["#ff5a4f", "#ff3f55", "#ff4660", "#ff6f6b"], 0.28)]];
  for (let i = 0; i < 40; i++) {
    const lat = Math.acos(1 - (2 * (i + 1.2)) / 46);
    const angle = i * GOLDEN;
    const [r, y] = shape(lat);
    const [r2, y2] = shape(lat + 0.02);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const along = new THREE.Vector3((r2 - r) * c, y2 - y, (r2 - r) * s);
    const out = new THREE.Vector3((y2 - y) * c, r - r2, (y2 - y) * s);
    const seed = globe(5, 6, (tilt) => [Math.sin(tilt) * 0.02, -Math.cos(tilt) * 0.034]);
    parts.push([plant(seed, new THREE.Vector3(r * c, y, r * s), along, out, 0), shine("#ffe08a", 0.4)]);
  }
  for (const leaf of around(7, 0.2, (angle, i) =>
    plant(
      blade({ long: 0.34 + (i % 2) * 0.05, wide: 0.095, thick: 0.028, curl: -0.7, flick: 1.5, belly: 0.35 }),
      new THREE.Vector3(Math.cos(angle) * 0.03, 0.375, Math.sin(angle) * 0.03),
      new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)),
      new THREE.Vector3(0, 1, 0),
      0.12,
    ),
  ))
    parts.push([leaf, shine(GREENS, 0.5)]);
  parts.push([
    stalk(
      [
        [0, 0.36, 0],
        [0.01, 0.5, 0],
        [0.06, 0.62, 0.02],
      ],
      0.028,
    ),
    BARK,
  ]);
  return fuse(field, parts);
}

function bananas() {
  const peel = shine(["#8f9f45", "#b9c04e", "#ffd94f", "#ffdf62", "#ffd950", "#ffd04a", "#f3bb42", "#5a4030"], 0.42);
  const [arc, stem, fan] = [0.78, 0.2, [-0.75, -0.26, 0.26, 0.75]];
  const thick = (t: number) =>
    lerp(0.06, 0.165, smoothstep(t, 0.08, 0.34)) * (1 - 0.7 * smoothstep(t, 0.74, 0.96)) * (t < 1 ? 1 : 0.4);
  const fingers = fan.map((spread): Part => {
    const size = 1 - Math.abs(spread) * 0.12;
    const finger = weave(24, 12, (row, column) => {
      const t = row / 23;
      const bend = lerp(1.32, -0.92, t);
      const angle = ring(column, 12);
      const r = thick(t) * (1 + 0.05 * Math.cos(angle * 5));
      const far = arc + Math.cos(angle) * r;
      return [Math.cos(bend) * far - stem, Math.sin(bend) * far * 1.05, -Math.sin(angle) * r];
    });
    return [
      finger
        .scale(size, size, size)
        .rotateY(spread)
        .translate(0, 0.76 * (1 - size), 0),
      peel,
    ];
  });
  const stub = stalk(
    [
      [0.04, 0.77, 0],
      [-0.02, 0.83, 0],
      [-0.1, 0.88, 0],
    ],
    0.08,
  );
  const field = union(...fan.map((spread) => ball([0.5 * Math.cos(spread), 0, -0.5 * Math.sin(spread)], [0.14, 0.5, 0.14])));
  return fuse(field, [...fingers, [stub, shine(["#b9b552", "#a08f48", "#6d5a34"], 0.6)]]);
}

export const FRUITS = { dragonfruit, watermelon, mangosteen, pineapple, orange, strawberry, bananas };
