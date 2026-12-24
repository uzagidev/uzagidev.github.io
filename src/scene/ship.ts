import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeFlameMaterial } from "./flame";
import { mergeJoints } from "./merge";
import { add, canvasTexture, drawLogo, mat } from "./props";

/** Tàu vũ trụ, mũi hướng +z. */
export class Ship {
  readonly group = new THREE.Group();
  /** Từ tâm tàu tới đế càng khi đã đáp. */
  static readonly GEAR = 1.42;
  /** Phi hành gia ngồi trong khoang lái, nhỏ lại cho vừa vòm kính. */
  static readonly SEAT = new THREE.Vector3(0, 0.88, 0.42);
  static readonly SEAT_SCALE = 0.54;
  private readonly canopy = new THREE.Group();
  private readonly gear: THREE.Group[] = [];
  private readonly flames: THREE.Mesh[] = [];
  private readonly flameMaterial = makeFlameMaterial();

  constructor() {
    const hull = mat("#efeae3", 0.42, 0.1);
    const violet = mat("#7f3dff", 0.4, 0.1, THREE.DoubleSide);
    const metal = mat("#cfcadb", 0.28, 0.85);
    const dark = mat("#1d1730", 0.55);
    const g = this.group;

    // Thân: khối tròn xoay, đuôi cắt phẳng để gắn logo
    const outline = [
      [0, -2.0],
      [0.62, -2.0],
      [0.7, -1.93],
      [0.88, -1.4],
      [1.0, -0.6],
      [1.02, 0.1],
      [0.93, 0.9],
      [0.7, 1.6],
      [0.42, 2.02],
      [0.16, 2.24],
      [0, 2.27],
    ];
    const spline = new THREE.SplineCurve(outline.slice(2).map(([x, y]) => new THREE.Vector2(x, y)));
    const points = [...outline.slice(0, 2).map(([x, y]) => new THREE.Vector2(x, y)), ...spline.getPoints(48)];
    points.forEach((p) => (p.x = Math.max(p.x, 0)));
    const body = add(g, new THREE.LatheGeometry(points, 64), hull);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1.08, 1, 0.92);
    const stripe = (z: number, r: number, w: number, m: THREE.Material) => {
      const s = add(g, new THREE.TorusGeometry(r, w, 12, 64), m, 0, 0, z);
      s.scale.set(1.08, 0.92, 1.6);
    };
    stripe(-1.36, 0.88, 0.045, violet);
    stripe(1.52, 0.72, 0.045, violet);
    stripe(-1.95, 0.64, 0.06, metal);
    const badge = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = "#170c38";
      ctx.fillRect(0, 0, 256, 256);
      drawLogo(ctx, 128, 128, 200);
    });
    const plate = add(g, new THREE.CircleGeometry(0.56, 48), new THREE.MeshBasicMaterial({ map: badge }), 0, 0, -2.012);
    plate.rotation.y = Math.PI;
    plate.scale.set(1.08, 0.92, 1);

    // Cửa sổ tròn hai bên
    for (const s of [-1, 1])
      for (const z of [-0.85, -0.2]) {
        const window = new THREE.Group();
        window.position.set(s * (z < -0.5 ? 1.03 : 1.09), 0.12, z);
        window.rotation.y = (s * Math.PI) / 2;
        add(window, new THREE.TorusGeometry(0.17, 0.045, 12, 32), metal);
        add(window, new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: "#ffcf87" }), 0, 0, 0.005);
        g.add(window);
      }

    // Cánh và hai động cơ
    const wing = new THREE.Shape();
    wing.moveTo(0, 0.75);
    wing.lineTo(1.15, -0.35);
    wing.quadraticCurveTo(1.3, -0.55, 1.25, -0.95);
    wing.lineTo(0, -0.75);
    const wingGeometry = new THREE.ExtrudeGeometry(wing, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.04,
      bevelSegments: 4,
      curveSegments: 16,
    });
    for (const s of [-1, 1]) {
      const w = add(g, wingGeometry, violet, s * 0.8, -0.18, -0.75);
      w.rotation.x = Math.PI / 2;
      w.scale.x = s;
      const pod = new THREE.Group();
      pod.position.set(s * 1.98, -0.24, -1.2);
      pod.rotation.x = Math.PI / 2;
      add(pod, new THREE.CapsuleGeometry(0.27, 0.8, 12, 32), hull);
      add(pod, new THREE.CylinderGeometry(0.285, 0.285, 0.14, 32), violet, 0, 0.18, 0);
      add(pod, new THREE.CylinderGeometry(0.2, 0.29, 0.32, 32, 1), dark, 0, -0.62, 0);
      add(pod, new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: "#ffc27a" }), 0, -0.785, 0).rotation.x =
        Math.PI / 2;
      const cone = new THREE.CylinderGeometry(0.27, 0.03, 3.4, 28, 1, true);
      cone.translate(0, -1.7, 0);
      this.flames.push(add(pod, cone, this.flameMaterial, 0, -0.76, 0));
      g.add(pod);
    }
    const fin = new THREE.Shape();
    fin.moveTo(0.55, 0);
    fin.quadraticCurveTo(0.0, 0.25, -0.35, 0.95);
    fin.lineTo(-0.75, 0.95);
    fin.lineTo(-0.6, 0);
    const finMesh = add(
      g,
      new THREE.ExtrudeGeometry(fin, {
        depth: 0.06,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.03,
        bevelSegments: 4,
      }),
      violet,
      0.03,
      0.72,
      -1.25,
    );
    finMesh.rotation.y = -Math.PI / 2;

    // Khoang lái
    const rimShape = add(g, new THREE.TorusGeometry(0.8, 0.075, 14, 64), metal, 0, 0.8, 0.35);
    rimShape.rotation.x = Math.PI / 2;
    rimShape.scale.set(0.95, 1.08, 1);
    const floor = add(g, new THREE.CylinderGeometry(0.78, 0.78, 0.06, 48), dark, 0, 0.8, 0.35);
    floor.scale.set(0.95, 1, 1.08);
    add(g, new RoundedBoxGeometry(0.62, 0.75, 0.16, 4, 0.07), violet, 0, 1.12, -0.06);
    const dash = add(g, new RoundedBoxGeometry(0.8, 0.2, 0.2, 4, 0.06), metal, 0, 0.9, 0.98);
    dash.rotation.x = 0.4;
    // Vòm kính lật về phía sau
    this.canopy.position.set(0, 0.82, -0.5);
    const glass = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 vN, vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vN, vV;
        void main(){ vec3 N=normalize(vN), V=normalize(vV); float rim=pow(1.-max(dot(N,V),0.),2.2);
          vec3 R=reflect(-V,N);
          float shine=smoothstep(.955,.975,dot(R,normalize(vec3(-.55,.62,.56))))*.85+smoothstep(.985,.99,dot(R,normalize(vec3(-.2,.85,.48))))*.5;
          vec3 c=mix(vec3(.62,.52,1.),vec3(.85,.93,1.),rim)+shine;
          gl_FragColor=vec4(c,.07+rim*.6+shine); 
          #include <colorspace_fragment>
        }`,
    });
    const dome = add(this.canopy, new THREE.SphereGeometry(1, 56, 32, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0, 0.85);
    dome.scale.set(0.76, 1.13, 0.86);
    dome.renderOrder = 2;
    g.add(this.canopy);

    // Càng đáp
    for (const a of [Math.PI / 2, Math.PI * 1.2, Math.PI * 1.8]) {
      const leg = new THREE.Group();
      leg.position.set(Math.cos(a) * 0.55, -0.72, Math.sin(a) * 0.95 - 0.1);
      const strut = add(leg, new THREE.CylinderGeometry(0.055, 0.055, 0.72, 14), metal, Math.cos(a) * 0.1, -0.32, 0);
      strut.rotation.z = Math.cos(a) * 0.3;
      add(leg, new THREE.CylinderGeometry(0.15, 0.2, 0.09, 24), dark, Math.cos(a) * 0.2, -0.65, 0);
      this.gear.push(leg);
      g.add(leg);
    }

    mergeJoints(g);
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.material instanceof THREE.ShaderMaterial) return;
      o.castShadow = o.receiveShadow = true;
    });
  }

  /** thrust, open, gear đều trong khoảng 0..1. */
  update(thrust: number, open: number, gear: number, time: number) {
    this.canopy.rotation.x = -open * 1.35;
    for (const leg of this.gear) {
      leg.visible = gear > 0.02;
      leg.scale.y = Math.max(gear, 0.02);
    }
    this.flameMaterial.uniforms.uPower.value = thrust;
    this.flameMaterial.uniforms.uTime.value = time;
    for (const f of this.flames) {
      f.visible = thrust > 0.02;
      f.scale.y = 0.2 + thrust * 0.8 + Math.sin(time * 31) * 0.05 * thrust;
    }
  }
}
