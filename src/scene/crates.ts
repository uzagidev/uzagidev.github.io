import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Tool as ToolContent } from "../content";
import { techIcons, type TechIcon } from "../techIcons";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat } from "./props";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const TINTS = ["#9a6bff", "#ff6fa8", "#ffb454", "#5fb4ff"];

const shell = () => mat("#46368f", 0.42, 0.15);
const dark = () => mat("#2a2540", 0.45, 0.2);

/** Huy hiệu mang logo công nghệ, đọc được từ cả hai mặt. */
function makeBadge(icon: TechIcon, trim: THREE.Material) {
  const badge = new THREE.Group();
  add(badge, new RoundedBoxGeometry(1.12, 1.12, 0.2, 4, 0.1), trim);
  const { color, path } = techIcons[icon];
  const face = canvasTexture(256, 256, (ctx) => {
    const back = ctx.createLinearGradient(0, 0, 200, 256);
    back.addColorStop(0, "#2c1c66");
    back.addColorStop(1, "#110828");
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 248, 44);
    ctx.fill();
    ctx.translate(48, 48);
    ctx.scale(160 / 24, 160 / 24);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  });
  const print = new THREE.MeshBasicMaterial({ map: face, transparent: true });
  for (const s of [1, -1]) {
    const side = add(badge, new THREE.PlaneGeometry(1.0, 1.0), print, 0, 0, s * 0.104);
    if (s < 0) side.rotation.y = Math.PI;
  }
  return mergeRigid(badge);
}

/** Chỗ lơ lửng của từng món: tối đa ba món một hàng, nhiều hơn thì xếp hai hàng. */
function arrange(count: number) {
  const top = count > 3 ? Math.floor(count / 2) : 0;
  return Array.from({ length: count }, (_, i) => {
    const upper = i < top;
    const inRow = upper ? top : count - top;
    const side = (upper ? i : i - top) - (inRow - 1) / 2;
    return {
      x: side * (top ? 1.2 : 1.36) + (top ? 0.25 : 0),
      y: upper ? 3.36 : (top ? 2.28 : 2.55) - Math.abs(side) * (top ? 0 : 0.3),
    };
  });
}

/** Tia sáng hắt lên từ trong thùng. */
function makeGlow(tint: string) {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 0.62, 2.6, 28, 1, true).translate(0, 1.3, 0),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTint: { value: new THREE.Color(tint) }, uPower: { value: 0 } },
      vertexShader: `varying float vY, vF; void main(){ vY=uv.y; vec4 v=modelViewMatrix*vec4(position,1.);
        vF=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz))); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform vec3 uTint; uniform float uPower; varying float vY, vF;
        void main(){ float a=pow(1.-vY,1.6)*vF*.5*uPower; gl_FragColor=vec4(uTint*a,a*.5); }`,
    }),
  );
}

interface Tool {
  pivot: THREE.Group;
  /** 0..1 khi được trỏ tới. */
  raised: number;
  whirl: number;
}

/** Thùng đồ nghề: nắp mở về phía sau, đồ bên trong bay lên. Đáy ở y = 0. */
export class Crate {
  readonly group = new THREE.Group();
  readonly tools: Tool[];
  open = 0;
  private readonly places: { x: number; y: number }[];
  private readonly lid = new THREE.Group();
  private readonly glow: ReturnType<typeof makeGlow>;
  private readonly strip: THREE.MeshBasicMaterial;
  private readonly tint: THREE.Color;

  constructor(index: number, items: ToolContent[]) {
    const tint = TINTS[index % TINTS.length];
    this.tint = new THREE.Color(tint);
    this.strip = new THREE.MeshBasicMaterial({ color: tint });
    const box = new THREE.Group();
    const trim = mat(tint, 0.45);
    // Bốn vách và đáy để khi mở nắp thấy được bên trong
    add(box, new RoundedBoxGeometry(1.9, 0.12, 1.3, 2, 0.05), dark(), 0, 0.08, 0);
    for (const s of [-1, 1]) {
      add(box, new RoundedBoxGeometry(1.9, 0.86, 0.12, 2, 0.05), shell(), 0, 0.46, s * 0.59);
      add(box, new RoundedBoxGeometry(0.12, 0.86, 1.3, 2, 0.05), shell(), s * 0.89, 0.46, 0);
      for (const z of [-1, 1]) add(box, new RoundedBoxGeometry(0.22, 0.94, 0.22, 2, 0.06), trim, s * 0.88, 0.47, z * 0.58);
    }
    this.group.add(mergeRigid(box));
    add(this.group, new THREE.BoxGeometry(1.1, 0.07, 0.02), this.strip, 0, 0.5, 0.655);

    const { lid } = this;
    lid.position.set(0, 0.92, -0.62);
    add(lid, new RoundedBoxGeometry(1.98, 0.18, 1.36, 3, 0.07), shell(), 0, 0.08, 0.62);
    add(lid, new RoundedBoxGeometry(0.36, 0.22, 1.4, 3, 0.07), trim, -0.6, 0.08, 0.62);
    add(lid, new RoundedBoxGeometry(0.36, 0.22, 1.4, 3, 0.07), trim, 0.6, 0.08, 0.62);
    this.group.add(mergeRigid(lid));

    this.glow = makeGlow(tint);
    this.glow.position.y = 0.6;
    this.group.add(this.glow);

    this.places = arrange(items.length);
    this.tools = items.map(({ icon }) => {
      const pivot = new THREE.Group();
      pivot.add(makeBadge(icon, trim));
      this.group.add(pivot);
      return { pivot, raised: 0, whirl: 0 };
    });
  }

  /**
   * @param wanted 1 khi xe đã dừng bên cạnh
   * @param focus món đang được trỏ tới, -1 nếu không có
   */
  update(wanted: number, focus: number, dt: number, clock: number, still: boolean, instant: boolean) {
    this.open = instant ? wanted : damp(this.open, wanted, 3.2, dt);
    if (Math.abs(this.open - wanted) < 0.001) this.open = wanted;
    const { open } = this;
    // Nắp bật quá đà một chút rồi mới đứng yên
    const swing = smoothstep(open, 0, 0.55);
    this.lid.rotation.x = -(swing + Math.sin(swing * Math.PI) * 0.12) * 1.95;
    this.glow.visible = open > 0.01;
    this.glow.material.uniforms.uPower.value = open * (0.9 + Math.sin(clock * 3) * 0.1);
    this.strip.color.copy(this.tint).multiplyScalar(0.45 + open * 0.75);
    this.tools.forEach((tool, i) => {
      const wait = (i / this.tools.length) * 0.24;
      const out = smoothstep(open, 0.28 + wait, 0.76 + wait);
      const { pivot } = tool;
      pivot.visible = out > 0.01;
      if (!pivot.visible) return;
      tool.raised = still ? Number(focus === i) : damp(tool.raised, Number(focus === i), 9, dt);
      tool.whirl = damp(tool.whirl, 0, 1.6, dt);
      const place = this.places[i];
      const rise = 1 - (1 - out) ** 2;
      const float = still ? 0 : Math.sin(clock * 1.1 + i * 2.1) * 0.09;
      pivot.position.set(place.x * out, lerp(0.4, place.y, rise) + float + tool.raised * 0.25, 0.1 + tool.raised * 1.1);
      pivot.scale.setScalar(
        Math.max(
          0.001,
          out *
            ((this.tools.length > 3 ? 0.88 : 1.02) + tool.raised * 0.4) *
            (1 - clamp(focus >= 0 && focus !== i ? 0.14 : 0, 0, 1)),
        ),
      );
      const sway = still ? 0 : Math.sin(clock * 0.8 + i * 1.7) * 0.4 * (1 - tool.raised);
      pivot.rotation.set(0.08, sway + (1 - out) * 5 + tool.whirl * Math.PI * 4, 0);
    });
  }
}
