import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { add, canvasTexture, drawLogo, mat } from "./props";

/** Góc khớp: [vai x, vai z, khuỷu x] và [hông x, hông z, gối x], trái rồi phải. */
interface Pose {
  armL: number[];
  armR: number[];
  legL: number[];
  legR: number[];
  head: number;
}

const POSES = {
  float: {
    armL: [-0.35, -1.0, -0.7],
    armR: [-0.7, 0.75, -0.95],
    legL: [-0.55, -0.16, 0.95],
    legR: [0.12, 0.2, 0.55],
    head: 0.05,
  },
  fly: {
    armL: [0.25, -0.35, -0.12],
    armR: [-2.95, 0.12, -0.08],
    legL: [0.12, -0.1, 0.12],
    legR: [0.28, 0.1, 0.42],
    head: -0.5,
  },
  wave: {
    armL: [0, -0.32, -0.25],
    armR: [0, 2.35, -0.45],
    legL: [0, -0.1, 0],
    legR: [0, 0.1, 0],
    head: -0.05,
  },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;

export class Astronaut {
  readonly group = new THREE.Group();
  /** Khoảng cách từ tâm nhân vật tới đế giày khi đứng thẳng. */
  static readonly FOOT = 1.44;
  private readonly limbs: Record<"armL" | "armR" | "legL" | "legR", [THREE.Group, THREE.Group]>;
  private readonly head = new THREE.Group();
  private readonly flames: THREE.Mesh[] = [];
  private readonly flameMaterial: THREE.ShaderMaterial;

  constructor() {
    const suit = mat("#efeae3", 0.72);
    const violet = mat("#7f3dff", 0.5);
    const joint = mat("#6d6787", 0.8);
    const metal = mat("#cfcadb", 0.28, 0.85);
    const dark = mat("#1d1730", 0.5);
    const body = new THREE.Group();
    body.scale.setScalar(0.85);
    this.group.add(body);

    // Thân
    add(body, new RoundedBoxGeometry(0.98, 1.0, 0.66, 6, 0.24), suit, 0, 0.1, 0);
    add(body, new RoundedBoxGeometry(0.86, 0.36, 0.6, 5, 0.17), suit, 0, -0.4, 0);
    const belt = add(body, new THREE.TorusGeometry(0.4, 0.05, 10, 40), violet, 0, -0.27, 0);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.09, 0.78, 1);
    // Bảng điều khiển trước ngực
    add(body, new RoundedBoxGeometry(0.52, 0.34, 0.14, 4, 0.05), metal, 0, 0.1, 0.35);
    add(body, new RoundedBoxGeometry(0.22, 0.17, 0.04, 2, 0.015), dark, -0.1, 0.12, 0.42);
    ["#ff7a59", "#ffb454", "#5cf0d2"].forEach((c, i) =>
      add(body, new THREE.SphereGeometry(0.032, 12, 8), new THREE.MeshBasicMaterial({ color: c }), 0.13, 0.2 - i * 0.085, 0.425),
    );

    // Balo phản lực, mặt sau in logo </>
    add(body, new RoundedBoxGeometry(0.84, 1.0, 0.36, 5, 0.12), metal, 0, 0.16, -0.46);
    const badge = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = "#7f3dff";
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 240, 56);
      ctx.fill();
      drawLogo(ctx, 128, 128, 190, "#ffffff");
    });
    const plate = add(
      body,
      new THREE.PlaneGeometry(0.52, 0.52),
      new THREE.MeshStandardMaterial({ map: badge, transparent: true, roughness: 0.5 }),
      0, 0.24, -0.645,
    );
    plate.rotation.y = Math.PI;

    this.flameMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform float uPower,uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float along=vUv.y; float core=pow(abs(dot(normalize(vN),vV)),1.6);
          float flick=.85+.15*sin(uTime*40.+along*18.);
          vec3 c=mix(vec3(.45,.16,1.),vec3(1.,.78,.5),pow(along,2.));
          float a=core*pow(along,1.3)*uPower*flick; gl_FragColor=vec4(c*a*1.5,a); 
          #include <colorspace_fragment>
        }`,
    });
    for (const x of [-0.24, 0.24]) {
      add(body, new THREE.CylinderGeometry(0.1, 0.16, 0.2, 20), dark, x, -0.42, -0.46);
      const cone = new THREE.CylinderGeometry(0.12, 0.02, 1.7, 20, 1, true);
      cone.translate(0, -0.85, 0);
      const flame = add(body, cone, this.flameMaterial, x, -0.5, -0.46);
      this.flames.push(flame);
    }

    // Mũ
    this.head.position.set(0, 0.68, 0);
    const collar = add(this.head, new THREE.TorusGeometry(0.33, 0.07, 12, 40), metal);
    collar.rotation.x = Math.PI / 2;
    add(this.head, new THREE.SphereGeometry(0.54, 48, 32), suit, 0, 0.42, 0);
    const rim = add(this.head, new THREE.SphereGeometry(0.46, 40, 28), violet, 0, 0.42, 0.135);
    rim.scale.set(1.02, 0.84, 1);
    const visor = add(
      this.head,
      new THREE.SphereGeometry(0.46, 48, 32),
      new THREE.MeshStandardMaterial({ color: "#ffb048", metalness: 1, roughness: 0.1, envMapIntensity: 1.7 }),
      0, 0.42, 0.165,
    );
    visor.scale.set(0.95, 0.76, 1);
    for (const s of [-1, 1]) {
      const cap = add(this.head, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 24), violet, s * 0.53, 0.42, 0);
      cap.rotation.z = Math.PI / 2;
      // Cặp ăng-ten "tai thỏ"
      const ear = new THREE.Group();
      ear.position.set(s * 0.2, 0.86, -0.06);
      ear.rotation.z = -s * 0.2;
      const shell = add(ear, new THREE.CapsuleGeometry(0.095, 0.4, 8, 20), suit, 0, 0.26, 0);
      shell.scale.z = 0.6;
      const inner = add(ear, new THREE.CapsuleGeometry(0.05, 0.32, 8, 16), violet, 0, 0.26, 0.032);
      inner.scale.z = 0.8;
      this.head.add(ear);
    }
    body.add(this.head);

    // Tay chân
    const limb = (x: number, y: number, r: number, upper: number, lower: number, foot: boolean) => {
      const root = new THREE.Group();
      root.position.set(x, y, 0);
      add(root, new THREE.SphereGeometry(r * 1.08, 24, 16), suit);
      add(root, new THREE.CapsuleGeometry(r, upper - r, 8, 24), suit, 0, -upper / 2, 0);
      const bend = new THREE.Group();
      bend.position.y = -upper;
      add(bend, new THREE.SphereGeometry(r * 0.98, 20, 14), joint);
      add(bend, new THREE.CapsuleGeometry(r * 0.94, lower - r, 8, 24), suit, 0, -lower / 2 - 0.02, 0);
      const band = add(bend, new THREE.TorusGeometry(r * 0.92, 0.04, 10, 28), violet, 0, -lower * 0.72, 0);
      band.rotation.x = Math.PI / 2;
      if (foot) {
        add(bend, new RoundedBoxGeometry(0.36, 0.26, 0.54, 5, 0.11), joint, 0, -lower - 0.06, 0.08);
        add(bend, new RoundedBoxGeometry(0.38, 0.08, 0.56, 3, 0.035), dark, 0, -lower - 0.16, 0.08);
      } else {
        const glove = add(bend, new THREE.SphereGeometry(r * 1.05, 24, 18), joint, 0, -lower - 0.06, 0);
        glove.scale.set(0.9, 1.15, 1);
        add(bend, new THREE.CapsuleGeometry(0.055, 0.1, 6, 12), joint, 0, -lower - 0.02, r * 0.95);
      }
      root.add(bend);
      body.add(root);
      return [root, bend] as [THREE.Group, THREE.Group];
    };
    this.limbs = {
      armL: limb(-0.55, 0.4, 0.17, 0.46, 0.4, false),
      armR: limb(0.55, 0.4, 0.17, 0.46, 0.4, false),
      legL: limb(-0.23, -0.5, 0.21, 0.5, 0.5, true),
      legR: limb(0.23, -0.5, 0.21, 0.5, 0.5, true),
    };

    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial)) {
        o.castShadow = o.receiveShadow = true;
      }
    });
  }

  /** Trộn tư thế nghỉ với tư thế bay (fly 0..1) và thêm nhịp cử động nhẹ. */
  update(rest: PoseName, next: PoseName, nextWeight: number, fly: number, time: number, motion: number) {
    const mix = (pick: (p: Pose) => number) =>
      THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(pick(POSES[rest]), pick(POSES[next]), nextWeight),
        pick(POSES.fly),
        fly,
      );
    const waving = ((rest === "wave" ? 1 - nextWeight : 0) + (next === "wave" ? nextWeight : 0)) * (1 - fly);
    (["armL", "armR", "legL", "legR"] as const).forEach((key, i) => {
      const [root, bend] = this.limbs[key];
      const sway = Math.sin(time * 0.9 + i * 1.7) * 0.07 * motion;
      root.rotation.x = mix((p) => p[key][0]) + sway * (1 - waving);
      root.rotation.z = mix((p) => p[key][1]) + sway * 0.6 * (1 - waving);
      bend.rotation.x = mix((p) => p[key][2]) + sway * (1 - waving);
      bend.rotation.z = key === "armR" ? waving * (0.35 + Math.sin(time * 5) * 0.35 * motion) : 0;
    });
    this.head.rotation.x = mix((p) => p.head);
    this.head.rotation.y = Math.sin(time * 0.5) * 0.12 * motion * (1 - fly);
    this.flameMaterial.uniforms.uPower.value = fly;
    this.flameMaterial.uniforms.uTime.value = time;
    for (const f of this.flames) {
      f.visible = fly > 0.02;
      f.scale.y = 0.35 + fly * 0.85 + Math.sin(time * 31) * 0.06 * fly;
    }
  }
}
