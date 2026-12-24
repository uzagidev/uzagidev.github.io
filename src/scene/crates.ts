import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ToolName } from "../content";
import { mergeRigid } from "./merge";
import { add, canvasTexture, mat, tube } from "./props";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const TINTS = ["#9a6bff", "#ff6fa8", "#ffb454"];

function extrude(shape: THREE.Shape, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return g.translate(0, 0, -depth / 2);
}

const suit = () => mat("#f1ebe2", 0.5);
const dark = () => mat("#2a2540", 0.45, 0.2);
const metal = () => mat("#c9c4dc", 0.3, 0.6);
const violet = () => mat("#9a6bff", 0.45);
const pink = () => mat("#ff6fa8", 0.45);
const shell = () => mat("#46368f", 0.42, 0.15);
const gold = () => mat("#ffb454", 0.4, 0.1);
const coral = () => mat("#ff8a6b", 0.5);

/** Mỗi món gói trong khối khoảng 1,2 đơn vị, mặt trước hướng về +Z. */
const models: Record<ToolName, (g: THREE.Group) => void> = {
  terminal(g) {
    add(g, new RoundedBoxGeometry(1.3, 0.95, 0.16, 3, 0.07), suit());
    const face = canvasTexture(256, 176, (ctx) => {
      ctx.fillStyle = "#160d33";
      ctx.fillRect(0, 0, 256, 176);
      ["#ff6fa8", "#ffb454", "#9a6bff"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(22 + i * 22, 20, 7, 0, 7);
        ctx.fill();
      });
      ctx.strokeStyle = "#a98bff";
      ctx.lineWidth = 15;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(48, 66);
      ctx.lineTo(88, 100);
      ctx.lineTo(48, 134);
      ctx.moveTo(116, 134);
      ctx.lineTo(178, 134);
      ctx.stroke();
    });
    add(g, new THREE.PlaneGeometry(1.16, 0.8), new THREE.MeshBasicMaterial({ map: face }), 0, 0, 0.085);
  },
  code(g) {
    for (const s of [-1, 1]) {
      tube(g, [s * 0.28, 0.42, 0], [s * 0.68, 0, 0], 0.085, violet());
      tube(g, [s * 0.68, 0, 0], [s * 0.28, -0.42, 0], 0.085, violet());
      for (const [x, y] of [
        [0.28, 0.42],
        [0.68, 0],
        [0.28, -0.42],
      ])
        add(g, new THREE.SphereGeometry(0.085, 14, 10), violet(), s * x, y, 0);
    }
    tube(g, [-0.13, -0.46, 0], [0.13, 0.46, 0], 0.075, gold());
  },
  branch(g) {
    tube(g, [-0.32, -0.5, 0], [-0.32, 0.5, 0], 0.07, suit());
    tube(g, [-0.32, -0.18, 0], [0.36, 0.2, 0], 0.07, suit());
    add(g, new THREE.SphereGeometry(0.2, 22, 16), violet(), -0.32, 0.5, 0);
    add(g, new THREE.SphereGeometry(0.2, 22, 16), violet(), -0.32, -0.5, 0);
    add(g, new THREE.SphereGeometry(0.2, 22, 16), coral(), 0.38, 0.22, 0);
  },
  pencil(g) {
    const pencil = new THREE.Group();
    add(pencil, new THREE.CylinderGeometry(0.16, 0.16, 0.95, 6), pink(), 0, 0.08, 0);
    add(pencil, new THREE.CylinderGeometry(0.165, 0.165, 0.12, 18), metal(), 0, 0.6, 0);
    add(pencil, new THREE.CylinderGeometry(0.15, 0.16, 0.16, 18), coral(), 0, 0.73, 0);
    add(pencil, new THREE.CylinderGeometry(0.16, 0.05, 0.26, 6), mat("#f0cf9f", 0.7), 0, -0.52, 0);
    add(pencil, new THREE.ConeGeometry(0.052, 0.1, 10), dark(), 0, -0.7, 0).rotation.x = Math.PI;
    pencil.rotation.z = -0.6;
    g.add(pencil);
  },
  palette(g) {
    const disc = new THREE.Shape().absellipse(0, 0, 0.68, 0.54, 0, Math.PI * 2);
    disc.holes.push(new THREE.Path().absellipse(0.3, -0.22, 0.13, 0.11, 0, Math.PI * 2, true));
    add(g, extrude(disc, 0.08), suit());
    [violet(), pink(), gold(), coral()].forEach((m, i) => {
      const a = 0.75 + i * 0.78;
      const dab = add(g, new THREE.SphereGeometry(0.12, 16, 12), m, Math.cos(a) * 0.44, Math.sin(a) * 0.32, 0.08);
      dab.scale.z = 0.5;
    });
  },
  cursor(g) {
    const arrow = new THREE.Shape(
      [
        [-0.4, 0.62],
        [-0.4, -0.46],
        [-0.14, -0.22],
        [0.05, -0.62],
        [0.24, -0.53],
        [0.06, -0.14],
        [0.42, -0.14],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    add(g, extrude(arrow, 0.14), pink());
  },
  gear(g) {
    const teeth = 9;
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth; i++)
      for (const [k, r] of [
        [0, 0.46],
        [0.22, 0.62],
        [0.5, 0.62],
        [0.72, 0.46],
      ]) {
        const a = ((i + k) / teeth) * Math.PI * 2;
        if (i + k === 0) shape.moveTo(r, 0);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    shape.holes.push(new THREE.Path().absarc(0, 0, 0.2, 0, Math.PI * 2, true));
    add(g, extrude(shape, 0.16), gold());
  },
  wrench(g) {
    const wrench = new THREE.Group();
    add(wrench, new RoundedBoxGeometry(0.2, 0.95, 0.13, 3, 0.05), metal(), 0, -0.12, 0);
    const jaw = new THREE.Shape().absarc(0, 0, 0.32, Math.PI * 0.5 + 0.55, Math.PI * 2.5 - 0.55, false);
    jaw.lineTo(0.13, 0.02);
    jaw.lineTo(-0.13, 0.02);
    add(wrench, extrude(jaw, 0.12), metal(), 0, 0.5, 0);
    add(wrench, new THREE.TorusGeometry(0.17, 0.075, 12, 26), metal(), 0, -0.66, 0);
    add(wrench, new RoundedBoxGeometry(0.22, 0.45, 0.16, 3, 0.06), coral(), 0, -0.18, 0);
    wrench.rotation.z = 0.6;
    g.add(wrench);
  },
  database(g) {
    for (const y of [-0.38, 0, 0.38]) {
      add(g, new THREE.CylinderGeometry(0.5, 0.5, 0.28, 32), suit(), 0, y, 0);
      add(g, new THREE.CylinderGeometry(0.505, 0.505, 0.07, 32), gold(), 0, y + 0.08, 0);
      add(g, new THREE.SphereGeometry(0.045, 10, 8), pink(), 0.2, y - 0.06, 0.47);
    }
  },
};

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
  private readonly lid = new THREE.Group();
  private readonly glow: ReturnType<typeof makeGlow>;
  private readonly strip: THREE.MeshBasicMaterial;
  private readonly tint: THREE.Color;

  constructor(index: number, names: ToolName[]) {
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

    this.tools = names.map((name) => {
      const model = new THREE.Group();
      models[name](model);
      const pivot = new THREE.Group();
      pivot.add(mergeRigid(model));
      this.group.add(pivot);
      return { pivot, raised: 0, whirl: 0 };
    });
  }

  /**
   * @param wanted 1 khi xe đã dừng bên cạnh
   * @param focus món đang được trỏ tới, -1 nếu không có
   */
  update(wanted: number, focus: number, dt: number, clock: number, still: boolean) {
    this.open = still ? wanted : damp(this.open, wanted, 3.2, dt);
    if (Math.abs(this.open - wanted) < 0.001) this.open = wanted;
    const { open } = this;
    // Nắp bật quá đà một chút rồi mới đứng yên
    const swing = smoothstep(open, 0, 0.55);
    this.lid.rotation.x = -(swing + Math.sin(swing * Math.PI) * 0.12) * 1.95;
    this.glow.visible = open > 0.01;
    this.glow.material.uniforms.uPower.value = open * (0.9 + Math.sin(clock * 3) * 0.1);
    this.strip.color.copy(this.tint).multiplyScalar(0.45 + open * 0.75);
    const middle = (this.tools.length - 1) / 2;
    this.tools.forEach((tool, i) => {
      const out = smoothstep(open, 0.3 + i * 0.08, 0.82 + i * 0.08);
      const { pivot } = tool;
      pivot.visible = out > 0.01;
      if (!pivot.visible) return;
      tool.raised = still ? Number(focus === i) : damp(tool.raised, Number(focus === i), 9, dt);
      tool.whirl = damp(tool.whirl, 0, 1.6, dt);
      const side = i - middle;
      const rise = 1 - (1 - out) ** 2;
      const float = still ? 0 : Math.sin(clock * 1.1 + i * 2.1) * 0.09;
      pivot.position.set(
        side * 1.62 * out,
        lerp(0.4, 2.75 - Math.abs(side) * 0.5, rise) + float + tool.raised * 0.25,
        0.1 + tool.raised * 1.1,
      );
      pivot.scale.setScalar(
        Math.max(0.001, out * (1.02 + tool.raised * 0.4) * (1 - clamp(focus >= 0 && focus !== i ? 0.14 : 0, 0, 1))),
      );
      const sway = still ? 0 : Math.sin(clock * 0.8 + i * 1.7) * 0.4 * (1 - tool.raised);
      pivot.rotation.set(0.08, sway + (1 - out) * 5 + tool.whirl * Math.PI * 4, 0);
    });
  }
}
