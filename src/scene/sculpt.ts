import * as THREE from "three";

export type Point = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;

const NUDGE = 0.0015;

export const ring = (step: number, steps: number) => (step / steps) * Math.PI * 2;

export const flatten = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;

export function ball([cx, cy, cz]: Point, [rx, ry, rz]: Point): Field {
  return (x, y, z) => {
    const px = (x - cx) / rx;
    const py = (y - cy) / ry;
    const pz = (z - cz) / rz;
    const near = Math.sqrt(px * px + py * py + pz * pz);
    const sx = px / rx;
    const sy = py / ry;
    const sz = pz / rz;
    const slope = Math.sqrt(sx * sx + sy * sy + sz * sz);
    return slope > 0 ? (near * (near - 1)) / slope : -Math.min(rx, ry, rz);
  };
}

export function limb([ax, ay, az]: Point, ar: number, [bx, by, bz]: Point, br: number): Field {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const length = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    const h = Math.min(Math.max((px * dx + py * dy + pz * dz) / length, 0), 1);
    const qx = px - dx * h;
    const qy = py - dy * h;
    const qz = pz - dz * h;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - ar - (br - ar) * h;
  };
}

export function box([cx, cy, cz]: Point, [hx, hy, hz]: Point, round: number): Field {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + round;
    const qy = Math.abs(y - cy) - hy + round;
    const qz = Math.abs(z - cz) - hz + round;
    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    const oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - round;
  };
}

export const union =
  (...fields: Field[]): Field =>
  (x, y, z) => {
    let d = Infinity;
    for (const field of fields) d = Math.min(d, field(x, y, z));
    return d;
  };

export const blend =
  (softness: number, ...fields: Field[]): Field =>
  (x, y, z) => {
    let d = fields[0](x, y, z);
    for (let i = 1; i < fields.length; i++) {
      const e = fields[i](x, y, z);
      const h = Math.max(softness - Math.abs(d - e), 0) / softness;
      d = Math.min(d, e) - (h * h * softness) / 4;
    }
    return d;
  };

export const above =
  (floor: number, field: Field): Field =>
  (x, y, z) =>
    Math.max(field(x, y, z), floor - y);

function settle(field: Field, p: THREE.Vector3, normal: THREE.Vector3) {
  const { x, y, z } = p;
  const d = field(x, y, z);
  normal.set(field(x + NUDGE, y, z) - d, field(x, y + NUDGE, z) - d, field(x, y, z + NUDGE) - d);
  const slope = Math.max(normal.length() / NUDGE, 0.2);
  p.addScaledVector(normal.normalize(), -d / slope);
  p.addScaledVector(normal, -field(p.x, p.y, p.z) / slope);
}

function sample(field: Field, from: Point, [nx, ny, nz]: number[], cell: number) {
  const values = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) {
      const row = nx * (j + ny * k);
      let i = 0;
      while (i < nx) {
        const d = field(from[0] + i * cell, from[1] + j * cell, from[2] + k * cell);
        const clear = Math.min(Math.max(Math.floor((Math.abs(d) * 0.6) / cell), 1), nx - i);
        for (let n = 0; n < clear; n++, i++) values[row + i] = d - Math.sign(d) * n * cell;
      }
    }
  return values;
}

export function sculpt(field: Field, from: Point, to: Point, cell: number) {
  const size = from.map((a, axis) => Math.ceil((to[axis] - a) / cell) + 1);
  const [nx, ny, nz] = size;
  const values = sample(field, from, size, cell);
  const steps = [1, nx, nx * ny];
  const cells = new Int32Array(values.length);
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const mean = [0, 0, 0];

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const here = i + nx * (j + ny * k);
        if (Math.abs(values[here]) > cell * 2) continue;
        let crossings = 0;
        mean.fill(0);
        for (let corner = 0; corner < 8; corner++) {
          const start = here + (corner & 1) + ((corner >> 1) & 1) * nx + (corner >> 2) * nx * ny;
          const a = values[start];
          for (let axis = 0; axis < 3; axis++) {
            if ((corner >> axis) & 1) continue;
            const b = values[start + steps[axis]];
            if (a < 0 === b < 0) continue;
            for (let n = 0; n < 3; n++) mean[n] += n === axis ? a / (a - b) : (corner >> n) & 1;
            crossings++;
          }
        }
        if (!crossings) continue;
        cells[here] = positions.length / 3;
        p.fromArray(mean)
          .divideScalar(crossings)
          .set(from[0] + (i + p.x) * cell, from[1] + (j + p.y) * cell, from[2] + (k + p.z) * cell);
        settle(field, p, normal);
        positions.push(p.x, p.y, p.z);
        normals.push(normal.x, normal.y, normal.z);
      }

  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = i + nx * (j + ny * k);
        const inside = values[here] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (inside === values[here + steps[axis]] < 0) continue;
          const u = steps[(axis + 1) % 3];
          const v = steps[(axis + 2) % 3];
          const a = cells[here - u - v];
          const b = cells[here - (inside ? v : u)];
          const c = cells[here];
          const d = cells[here - (inside ? u : v)];
          index.push(a, b, c, a, c, d);
        }
      }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

export function weave(rows: number, columns: number, at: (row: number, column: number) => Point) {
  const positions = new Float32Array(rows * columns * 3);
  const uv = new Float32Array(rows * columns * 2);
  const index: number[] = [];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const a = row * columns + column;
      positions.set(at(row, column), a * 3);
      uv[a * 2] = column / columns;
      uv[a * 2 + 1] = row / (rows - 1);
      if (row === rows - 1) continue;
      const b = row * columns + ((column + 1) % columns);
      index.push(a, a + columns, b, b, a + columns, b + columns);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

interface Hoop {
  radius: number | ((angle: number) => number);
  thick: number;
  tall: number;
  y?: number;
  columns?: number;
}

export const hoop = ({ radius, thick, tall, y = 0, columns = 28 }: Hoop) =>
  weave(9, columns, (row, column) => {
    const around = ring(row, 8) - Math.PI;
    const angle = ring(column, columns);
    const r = (typeof radius === "number" ? radius : radius(angle)) + flatten(Math.cos(around), 0.7) * thick;
    return [Math.cos(angle) * r, y + flatten(Math.sin(around), 0.7) * tall, Math.sin(angle) * r];
  });

export const turned = (profile: [number, number][], columns = 24) =>
  weave(profile.length, columns, (row, column) => {
    const angle = ring(column, columns);
    const [r, y] = profile[row];
    return [Math.cos(angle) * r, y, Math.sin(angle) * r];
  });

export const bellows = (y: number, tall: number, radius: number) =>
  weave(17, 24, (row, column) => {
    const angle = ring(column, 24);
    const r = radius + 0.02 * Math.abs(Math.sin((row / 4) * Math.PI)) ** 0.7;
    return [Math.cos(angle) * r, y + (row / 16 - 0.5) * tall, Math.sin(angle) * r];
  });

function surface(field: Field, along: (r: number) => Point) {
  let near = 0;
  let far = 0.8;
  for (let i = 0; i < 16; i++) {
    const middle = (near + far) / 2;
    if (field(...along(middle)) < 0) near = middle;
    else far = middle;
  }
  return near;
}

export const girth = (field: Field, y: number) => (angle: number) =>
  surface(field, (r) => [Math.cos(angle) * r, y, Math.sin(angle) * r]);

export function lay(geometry: THREE.BufferGeometry, field: Field, lift: number) {
  const { position } = geometry.attributes;
  const p = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    p.z = surface(field, (z) => [p.x, p.y, z]);
    settle(field, p, normal);
    p.addScaledVector(normal, lift);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
