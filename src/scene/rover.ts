import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeJoints } from "./merge";
import { add, canvasTexture, drawLogo, mat, tube } from "./props";

const { damp, clamp } = THREE.MathUtils;
const WHEEL = 0.36;
const AXLES = [-1.12, 0, 1.12];
const DUST = 36;

/** Xe tự hành: mũi quay về +X, bánh chạm mặt phẳng y = 0. */
export class Rover {
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly tires: THREE.InstancedMesh;
  private readonly hubs: THREE.InstancedMesh;
  private readonly dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly pose = new THREE.Object3D();
  private speed = 0;
  private hopped = 10;

  /** @param ground bán kính hành tinh, để bánh xe bám theo mặt đất cong */
  constructor(private readonly ground: number) {
    const suit = mat("#f1ebe2", 0.5);
    const violet = mat("#7a3cf0", 0.45, 0.1);
    const dark = mat("#2a2540", 0.45, 0.2);
    const metal = mat("#b9b4cc", 0.35, 0.6);
    const gold = mat("#ffb454", 0.35, 0.15);
    const { body, head } = this;

    // Thân xe
    add(body, new RoundedBoxGeometry(2.5, 0.62, 1.25, 4, 0.16), suit, 0, 1.02, 0);
    add(body, new RoundedBoxGeometry(2.56, 0.14, 1.3, 3, 0.06), violet, 0, 0.92, 0);
    add(body, new RoundedBoxGeometry(1.5, 0.1, 1.0, 3, 0.04), dark, -0.35, 1.36, 0);
    // Đèn pha
    for (const z of [-0.4, 0.4]) {
      const rim = add(body, new THREE.CylinderGeometry(0.14, 0.14, 0.1, 20), dark, 1.26, 1.12, z);
      rim.rotation.z = Math.PI / 2;
      const lamp = add(body, new THREE.CylinderGeometry(0.1, 0.1, 0.12, 20), LAMP, 1.27, 1.12, z);
      lamp.rotation.z = Math.PI / 2;
    }
    // Pin mặt trời trên lưng
    const cells = canvasTexture(256, 160, (ctx) => {
      ctx.fillStyle = "#1b1350";
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = "#7d6bff";
      ctx.lineWidth = 3;
      for (let x = 0; x <= 256; x += 32) ctx.strokeRect(x, -4, 0.1, 170);
      for (let y = 0; y <= 160; y += 40) ctx.strokeRect(-4, y, 264, 0.1);
    });
    const wing = new THREE.Group();
    wing.position.set(-0.55, 1.62, 0);
    wing.rotation.x = 0.42;
    add(wing, new RoundedBoxGeometry(1.55, 0.06, 1.35, 2, 0.02), metal);
    const panel = add(
      wing,
      new THREE.PlaneGeometry(1.45, 1.25),
      new THREE.MeshStandardMaterial({ map: cells, roughness: 0.25, metalness: 0.3 }),
      0,
      0.035,
      0,
    );
    panel.rotation.x = -Math.PI / 2;
    tube(body, [-0.55, 1.35, 0], [-0.55, 1.62, 0], 0.07, metal);
    body.add(wing);
    // Logo bên hông
    const badge = canvasTexture(128, 128, (ctx) => {
      ctx.fillStyle = "#1a1238";
      ctx.beginPath();
      ctx.arc(64, 64, 62, 0, Math.PI * 2);
      ctx.fill();
      drawLogo(ctx, 64, 64, 92);
    });
    add(
      body,
      new THREE.CircleGeometry(0.23, 32),
      new THREE.MeshBasicMaterial({ map: badge, transparent: true }),
      -0.75,
      1.08,
      0.632,
    );
    // Càng treo hai bên
    for (const z of [-0.78, 0.78]) {
      tube(body, [AXLES[0], WHEEL + 0.05, z], [-0.5, 0.86, z * 0.86], 0.055, metal);
      tube(body, [-0.5, 0.86, z * 0.86], [AXLES[1], WHEEL + 0.05, z], 0.055, metal);
      tube(body, [-0.5, 0.86, z * 0.86], [0.45, 0.92, z * 0.86], 0.055, metal);
      tube(body, [0.45, 0.92, z * 0.86], [AXLES[2], WHEEL + 0.05, z], 0.055, metal);
    }
    // Cần ăng-ten
    tube(body, [-1.05, 1.3, -0.45], [-1.2, 2.35, -0.5], 0.025, metal);
    add(body, new THREE.SphereGeometry(0.075, 16, 12), gold, -1.2, 2.38, -0.5);

    // Cổ và đầu máy ảnh có tai thỏ
    tube(body, [0.82, 1.3, 0], [0.82, 1.98, 0], 0.075, metal);
    head.position.set(0.82, 2.12, 0);
    add(head, new RoundedBoxGeometry(0.52, 0.42, 0.78, 4, 0.13), suit);
    add(head, new RoundedBoxGeometry(0.12, 0.27, 0.6, 3, 0.06), dark, 0.23, 0, 0);
    for (const z of [-0.15, 0.15]) {
      const eye = add(head, new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20), LAMP, 0.285, 0, z);
      eye.rotation.z = Math.PI / 2;
      const ear = add(head, new THREE.CapsuleGeometry(0.075, 0.42, 6, 14), suit, -0.05, 0.44, z * 1.35);
      ear.rotation.x = z * 1.1;
      const inner = add(head, new THREE.CapsuleGeometry(0.035, 0.32, 4, 10), violet, 0.0, 0.44, z * 1.35);
      inner.rotation.x = z * 1.1;
    }
    body.add(head);
    this.group.add(body);
    mergeJoints(this.group);

    // Sáu bánh dùng chung hai lệnh vẽ
    const tire = new THREE.TorusGeometry(WHEEL - 0.12, 0.13, 10, 28);
    tire.scale(1, 1, 1.25);
    const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.2, 6);
    hub.rotateX(Math.PI / 2);
    this.tires = new THREE.InstancedMesh(tire, dark, 6);
    this.hubs = new THREE.InstancedMesh(hub, gold, 6);
    for (const m of [this.tires, this.hubs]) m.frustumCulled = false;
    this.group.add(this.tires, this.hubs);

    this.dust = makeDustTrail();
    this.group.add(this.dust);
  }

  /** Chiều cao khung vẽ tính bằng điểm ảnh thật, để hạt bụi đúng cỡ. */
  set pixels(value: number) {
    this.dust.material.uniforms.uSize.value = value / 2;
  }

  /** Nhún lên khi được bấm vào. */
  hop() {
    if (this.hopped > 0.9) this.hopped = 0;
  }

  /**
   * @param distance quãng đường đã đi
   * @param look 0 nhìn đường, 1 ngẩng lên nhìn đồ nghề
   */
  update(distance: number, moved: number, look: number, dt: number, clock: number) {
    this.speed = damp(this.speed, dt > 0 ? moved / dt : 0, 8, dt);
    const drive = clamp(Math.abs(this.speed) / 5, 0, 1);
    this.hopped += dt;
    const h = clamp(this.hopped / 0.7, 0, 1);
    const jump = Math.sin(h * Math.PI) * 0.7;
    const bump = (x: number) => (Math.sin(x * 3.1) + Math.sin(x * 5.3 + 1)) * 0.035 * drive;
    const { body, head, pose } = this;
    const front = bump(distance + AXLES[2]);
    const back = bump(distance + AXLES[0]);
    body.position.y = jump + (front + back) / 2 + Math.sin(clock * 1.7) * 0.008;
    body.rotation.z = Math.atan2(front - back, 2.24) - clamp(this.speed * 0.006, -0.06, 0.06);
    head.rotation.z = 0.06 + look * 0.34;
    head.rotation.y = Math.sin(clock * 0.7) * 0.22 * (1 - drive) - look * 0.12;

    for (let i = 0; i < 6; i++) {
      const x = AXLES[i % 3];
      pose.position.set(x, WHEEL + bump(distance + x) + jump * 0.8 - (x * x) / (2 * this.ground), i < 3 ? 0.84 : -0.84);
      pose.rotation.z = -distance / WHEEL;
      pose.updateMatrix();
      this.tires.setMatrixAt(i, pose.matrix);
      this.hubs.setMatrixAt(i, pose.matrix);
    }
    this.tires.instanceMatrix.needsUpdate = this.hubs.instanceMatrix.needsUpdate = true;
    this.dust.visible = drive > 0.02;
    this.dust.material.uniforms.uTime.value = clock;
    this.dust.material.uniforms.uDrive.value = drive * Math.sign(this.speed || 1);
  }
}

const LAMP = new THREE.MeshBasicMaterial({ color: "#ffe2a8" });

/** Bụi đỏ cuốn lên sau bánh xe, tính hết trên card đồ hoạ. */
function makeDustTrail() {
  const seed = new Float32Array(DUST * 3).map(() => Math.random());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(seed, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uDrive: { value: 0 }, uSize: { value: 1 } },
      vertexShader: `uniform float uTime,uDrive,uSize; varying float vA;
        void main(){ float age=fract(uTime*(.8+position.x*.5)+position.y), side=position.z<.5?-1.:1.;
          float dir=sign(uDrive);
          vec3 p=vec3(-dir*(1.15+age*2.4*(.6+position.x*.6)), .12+age*(.35+position.x*.7), side*(.84+(position.y-.5)*.5));
          vA=(1.-age)*smoothstep(0.,.12,age)*abs(uDrive)*.4;
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
          gl_PointSize=uSize*(.35+age*1.1)*projectionMatrix[1][1]/-v.z; }`,
      fragmentShader: `varying float vA; void main(){ float r=length(gl_PointCoord*2.-1.);
        gl_FragColor=vec4(.62,.34,.21,vA*smoothstep(1.,.1,r)); }`,
    }),
  );
  points.frustumCulled = false;
  return points;
}
