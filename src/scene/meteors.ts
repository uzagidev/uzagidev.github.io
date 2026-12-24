import * as THREE from "three";

const COUNT = 70;
const DURATION = 5.5;

/** Mưa sao băng: vệt sáng vẽ thẳng lên bầu trời, bay sau lưng các hành tinh. */
export class Meteors {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private age = DURATION;

  constructor() {
    const seed = new Float32Array(COUNT * 16);
    const corner = new Float32Array(COUNT * 8);
    const index: number[] = [];
    for (let i = 0; i < COUNT; i++) {
      const values = [Math.random(), Math.random(), Math.random(), Math.random()];
      for (let k = 0; k < 4; k++) {
        seed.set(values, (i * 4 + k) * 4);
        corner.set([k & 1, k >> 1], (i * 4 + k) * 2);
      }
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 12), 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    geometry.setAttribute("corner", new THREE.BufferAttribute(corner, 2));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uAge: { value: 0 }, uAspect: { value: 1 } },
        vertexShader: `attribute vec4 seed; attribute vec2 corner; uniform float uAge,uAspect; varying vec2 vC; varying float vA; varying float vTint;
          void main(){ vC=corner; vTint=seed.w;
            float life=.7+seed.z*.7; float t=(uAge-seed.x*${(DURATION - 1.5).toFixed(1)})/life;
            float size=.35+seed.w*seed.w*.9;
            vec2 dir=normalize(vec2(-1.,-.52-seed.y*.16)); vec2 side=vec2(-dir.y,dir.x);
            vec2 start=vec2(mix(-.7,1.9,seed.y)*uAspect,1.15+seed.z*.35);
            vec2 head=start+dir*t*(1.6+size*1.6);
            float len=(.35+size*.5)*smoothstep(0.,.25,t);
            vec2 p=head-dir*len*corner.x+side*(corner.y-.5)*.034*size;
            vA=step(0.,t)*step(t,1.)*smoothstep(1.,.65,t);
            gl_Position=vec4(p.x/uAspect,p.y,.9999,1.); if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
        fragmentShader: `varying vec2 vC; varying float vA,vTint;
          void main(){ float across=1.-abs(vC.y*2.-1.); float tail=pow(1.-vC.x,2.2);
            float a=pow(across,1.5)*tail*vA*smoothstep(0.,.012,vC.x);
            vec3 c=mix(mix(vec3(.62,.45,1.),vec3(1.,.72,.42),step(.6,vTint)),vec3(1.),pow(1.-vC.x,8.));
            gl_FragColor=vec4(c*a*1.9,a); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  start() {
    if (this.age >= DURATION) this.age = 0;
  }

  update(dt: number, aspect: number) {
    this.age = Math.min(this.age + dt, DURATION);
    this.mesh.visible = this.age < DURATION;
    this.mesh.material.uniforms.uAge.value = this.age;
    this.mesh.material.uniforms.uAspect.value = aspect;
  }
}
