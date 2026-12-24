import * as THREE from "three";

/** Bầu trời sao lấp lánh, luôn ở vô cực quanh camera. */
export function makeStars(count: number, pixelRatio: number) {
  const pos = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  const v = new THREE.Vector3();
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0.75));
  const tints = ["#ffffff", "#cfd6ff", "#ffe2bd", "#d9c4ff"].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    v.randomDirection();
    // Hơn một nửa số sao dồn về dải Ngân Hà
    if (Math.random() < 0.55) {
      v.y *= 0.04 + Math.random() * 0.2;
      v.normalize().applyQuaternion(tilt);
    }
    v.multiplyScalar(900).toArray(pos, i * 3);
    tints[Math.floor(Math.random() ** 1.5 * tints.length)].toArray(color, i * 3);
    seed[i * 2] = Math.random();
    seed[i * 2 + 1] = Math.random() ** 7; // vài ngôi sáng hẳn, còn lại li ti
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 2));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uDpr: { value: pixelRatio } },
    vertexShader: `attribute vec3 color; attribute vec2 seed; uniform float uTime,uDpr; varying vec3 vC; varying float vA, vBig;
      void main(){ vC=color; vBig=smoothstep(.25,.7,seed.y);
        float tw=.5+.5*sin(uTime*(.6+seed.x*2.4)+seed.x*60.);
        vA=mix(.35,1.,tw)*mix(.75,1.,sqrt(seed.y));
        gl_PointSize=uDpr*(1.9+sqrt(seed.y)*2.6+vBig*20.*(.6+.4*tw));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vA, vBig;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p);
        float dot_=smoothstep(1.,.2,r);
        float cross_=max(0.,1.-r)*(.02/(abs(p.x)+.02)+.02/(abs(p.y)+.02))*.8+smoothstep(.28,.0,r);
        float a=vA*mix(dot_,min(cross_,1.),vBig); gl_FragColor=vec4(vC*a,a); }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -1;
  return points;
}

/** Bụi sao gần: đứng yên thì là chấm nhỏ, bay nhanh thì kéo thành vệt. */
export function makeDust(count: number) {
  const pos = new Float32Array(count * 6);
  const end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) pos[i * 6 + k] = pos[i * 6 + 3 + k] = Math.random();
    end[i * 2 + 1] = 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("end", new THREE.BufferAttribute(end, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uCam: { value: new THREE.Vector3() }, uStretch: { value: new THREE.Vector3() }, uPower: { value: 0 } },
    vertexShader: `attribute float end; uniform vec3 uCam,uStretch; varying float vA;
      const float S=90.;
      void main(){ vec3 rel=mod(position*S-uCam,S)-S*.5; float d=length(rel);
        vA=smoothstep(S*.5,S*.3,d)*smoothstep(3.,9.,d)*(1.-end*.9);
        gl_Position=projectionMatrix*viewMatrix*vec4(uCam+rel+uStretch*end,1.); }`,
    fragmentShader: `uniform float uPower; varying float vA; void main(){ float a=vA*uPower; gl_FragColor=vec4(vec3(.8,.76,1.)*a,a); }`,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  return lines;
}
