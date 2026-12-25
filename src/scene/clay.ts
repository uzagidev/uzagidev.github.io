import * as THREE from "three";
import type { Field } from "./sculpt";

export interface Finish {
  color: string | string[];
  shade?: (u: number, v: number) => number;
  rough?: number;
  metal?: number;
  glow?: number;
}

const REACH = [0.28, 0.16, 0.08, 0.035];
const SHADE = new THREE.Color("#a795d8").multiplyScalar(0.45);
const BRIGHT = 0.2;

function openness(field: Field, p: THREE.Vector3, n: THREE.Vector3) {
  let open = 0;
  for (const h of REACH) {
    const seen = Math.min(field(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h) / h, 1);
    if (h === REACH[0] && seen > 0.97) return 1;
    open += Math.max(seen, 0);
  }
  return open / REACH.length;
}

function ramp(colors: string[]) {
  const stops = colors.map((color) => new THREE.Color(color));
  return (t: number, out: THREE.Color) => {
    const at = THREE.MathUtils.clamp(t, 0, 1) * (stops.length - 1);
    const i = Math.min(Math.floor(at), Math.max(stops.length - 2, 0));
    return out.lerpColors(stops[i], stops[Math.min(i + 1, stops.length - 1)], at - i);
  };
}

export function coat(geometry: THREE.BufferGeometry, look: Finish, around: Field) {
  const { color, shade = (_, v) => v, rough = 0.6, metal = 0, glow = 0 } = look;
  const { position, normal, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const finish = new Float32Array(position.count * 3);
  const paint = ramp([color].flat());
  const tone = new THREE.Color();
  const dark = new THREE.Color();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const open = glow > BRIGHT ? 1 : openness(around, p.fromBufferAttribute(position, i), n.fromBufferAttribute(normal, i));
    paint(uv ? shade(uv.getX(i), uv.getY(i)) : 0, tone);
    dark.copy(tone).multiply(SHADE);
    tone.lerpColors(dark, tone, open).toArray(colors, i * 3);
    finish[i * 3] = rough;
    finish[i * 3 + 1] = metal;
    finish[i * 3 + 2] = glow;
  }
  const part = new THREE.BufferGeometry();
  part.setAttribute("position", position);
  part.setAttribute("normal", normal);
  part.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  part.setAttribute("finish", new THREE.BufferAttribute(finish, 3));
  part.setIndex(geometry.index);
  return part;
}

export function makeClay() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "attribute vec3 finish; varying vec3 vFinish;\n#include <common>")
      .replace("#include <begin_vertex>", "vFinish=finish;\n#include <begin_vertex>");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "varying vec3 vFinish;\n#include <common>")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=vFinish.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor=vFinish.y;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vColor*vFinish.z;");
  };
  return material;
}
