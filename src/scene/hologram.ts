import * as THREE from "three";
import { projects } from "../projects";
import { HIGH, Slides, WIDE } from "./slides";

const WIDTH = 9.2;
const HEIGHT = (WIDTH * HIGH) / WIDE;
const HOLD = 4.5;
const SWAP = 0.5;

interface Projection {
  project: number;
  near: number;
  lit: boolean;
  source: THREE.Vector3;
  at: THREE.Vector3;
  facing: THREE.Quaternion;
  size: number;
  clock: number;
  dt: number;
}

export class Hologram {
  readonly group = new THREE.Group();
  active = -1;
  private readonly tints = projects.map(({ color }) => new THREE.Color(color));
  private readonly reels: (Slides | undefined)[] = projects.map(() => undefined);
  private readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly corner = new THREE.Vector3();
  private power = 0;
  private glow = 0;
  private index = -1;
  private age = 0;
  private swap = 1;

  constructor() {
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(WIDTH, HEIGHT),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: null },
          uTint: { value: new THREE.Color() },
          uPower: { value: 0 },
          uGlow: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `uniform sampler2D uMap; uniform vec3 uTint; uniform float uPower,uGlow,uTime; varying vec2 vUv;
          const vec2 S=vec2(16.,10.); const float bezel=.33;
          void main(){ vec2 p=vUv*S;
            float cut=.9; float d=min(min(min(p.x,S.x-p.x),min(p.y,S.y-p.y)),min((p.x+S.y-p.y-cut)*.7071,(S.x-p.x+p.y-cut)*.7071));
            if(d<0.) discard;
            float open=smoothstep(0.,.7,uPower); if(abs(vUv.y-.5)>.5*open+.004) discard;
            float unstable=1.-smoothstep(.5,1.,uPower);
            float row=floor(vUv.y*40.); float jitter=(fract(sin(row*91.3+floor(uTime*18.))*4375.5)-.5)*unstable*.12;
            vec3 c=texture2D(uMap,(p-bezel)/(S-2.*bezel)+vec2(jitter,0.)).rgb;
            float scan=.88+.12*sin(vUv.y*640.*.9);
            float sweep=smoothstep(.06,0.,abs(fract(uTime*.14)-1.+vUv.y))*.12;
            c=mix(c,uTint*dot(c,vec3(.3,.6,.1))*1.6,.07)*scan+uTint*.014+sweep*mix(uTint,vec3(1.),.2);
            c=mix(c,uTint*.04,smoothstep(bezel+.05,bezel-.05,d));
            float edge=smoothstep(.13,.07,d-uGlow*.05); float glow=exp(-d*2.4)*(.35+uGlow*.35);
            c=mix(c+glow*uTint,mix(uTint,vec3(1.),.48+uGlow*.3)*1.2,edge);
            gl_FragColor=vec4(c,(.965+.035*edge)*smoothstep(0.,.25,uPower));
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.screen.renderOrder = 3;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(15), 3));
    geometry.setAttribute("along", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1]), 1));
    geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
    this.beam = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTint: { value: new THREE.Color() }, uPower: { value: 0 } },
        vertexShader:
          "attribute float along; varying float vA; void main(){ vA=along; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "uniform vec3 uTint; uniform float uPower; varying float vA; void main(){ float a=mix(.45,.07,sqrt(vA))*uPower; gl_FragColor=vec4(uTint*a,a); }",
      }),
    );
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 2;
    this.group.add(this.screen, this.beam);
  }

  update({ project, near, lit, source, at, facing, size, clock, dt }: Projection) {
    const index = Math.round(project);
    const settled = projects[index] ? near * (1 - THREE.MathUtils.smoothstep(Math.abs(project - index), 0.08, 0.3)) : 0;
    this.power = THREE.MathUtils.damp(this.power, settled, dt ? 7 : 1e6, dt || 1);
    this.glow = THREE.MathUtils.damp(this.glow, lit ? 1 : 0, dt ? 9 : 1e6, dt || 1);
    this.group.visible = this.power > 0.01;
    this.active = this.power > 0.6 ? index : -1;
    if (!this.group.visible) return;
    const { uniforms } = this.screen.material;
    const power = this.power * (1 - 0.6 * this.flicker(index, dt));
    uniforms.uTint.value.copy(this.tints[index]);
    uniforms.uPower.value = power;
    uniforms.uGlow.value = this.glow;
    uniforms.uTime.value = clock;
    const beam = this.beam.material.uniforms;
    beam.uTint.value.copy(this.tints[index]).convertLinearToSRGB();
    beam.uPower.value = power * (0.92 + 0.08 * Math.sin(clock * 23));
    this.screen.position.copy(at);
    this.screen.quaternion.copy(facing);
    this.screen.scale.setScalar(size);
    this.screen.updateMatrixWorld();
    const points = this.beam.geometry.getAttribute("position") as THREE.BufferAttribute;
    points.setXYZ(0, source.x, source.y, source.z);
    const open = Math.min(1, power / 0.7);
    this.corners(open).forEach((c, i) => points.setXYZ(i + 1, c.x, c.y, c.z));
    points.needsUpdate = true;
  }

  private flicker(index: number, dt: number) {
    const { uMap } = this.screen.material.uniforms;
    if (index !== this.index) this.age = 0;
    else if (this.active === index) this.age += dt;
    const next = this.reel(index).at(Math.floor(this.age / HOLD));
    if (index !== this.index || !dt) this.swap = 1;
    else if (next !== uMap.value && this.swap === 1) this.swap = 0;
    this.index = index;
    this.swap = Math.min(1, this.swap + dt / SWAP);
    if (this.swap >= 0.5) uMap.value = next;
    return 1 - Math.abs(this.swap * 2 - 1);
  }

  private reel(index: number) {
    return (this.reels[index] ??= new Slides(projects[index].images, projects[index].color, index));
  }

  warm(renderer: THREE.WebGLRenderer) {
    const index = this.reels.findIndex((reel) => !reel);
    if (index < 0) return this.reels.some((reel) => reel!.upload(renderer));
    const reel = this.reel(index);
    if (!projects[index].images.length) renderer.initTexture(reel.at(0));
    return true;
  }

  private corners(open = 1) {
    return [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([x, y]) =>
      this.corner
        .set((x * WIDTH) / 2, (y * HEIGHT * open) / 2, 0)
        .applyMatrix4(this.screen.matrixWorld)
        .clone(),
    );
  }

  contains(point: THREE.Vector2, camera: THREE.Camera) {
    if (this.active < 0) return false;
    const box = new THREE.Box2();
    this.corners().forEach((c) => {
      c.project(camera);
      box.expandByPoint(new THREE.Vector2(c.x, c.y));
    });
    return box.containsPoint(point);
  }

  dispose() {
    this.reels.forEach((reel) => reel?.dispose());
  }
}
