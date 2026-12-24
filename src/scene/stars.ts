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
      void main(){ vC=color; vBig=smoothstep(.3,.75,seed.y);
        // Mỗi ngôi có nhịp riêng: nền nhấp nháy êm, thỉnh thoảng loé sáng
        float beat=uTime*(.7+seed.x*2.2)+seed.x*60.;
        float tw=.5+.5*sin(beat);
        float flash=pow(.5+.5*sin(beat*.37+seed.x*19.),14.);
        vA=mix(.3,1.,tw)*mix(.7,1.,sqrt(seed.y))+flash*.7;
        gl_PointSize=uDpr*(1.8+sqrt(seed.y)*2.8+vBig*24.*(.55+.3*tw+.45*flash));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vA, vBig;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); float edge=max(0.,1.-r);
        float dust=smoothstep(1.,.2,r);
        // Sao lớn: lõi trắng, quầng sáng mềm và bốn tia
        float core=smoothstep(.2,.04,r);
        float glow=edge*edge*edge*.35;
        float rays=edge*edge*(.018/(abs(p.x)+.018)+.018/(abs(p.y)+.018));
        float a=min(vA,1.3)*mix(dust,min(core+glow+rays,1.),vBig);
        gl_FragColor=vec4(mix(vC,vec3(1.),core*vBig*.7)*a,min(a,1.)); }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -1;
  return points;
}

/** Bụi sao gần: đứng yên thì là chấm nhỏ, bay nhanh thì kéo thành vệt dài. */
export function makeDust(count: number) {
  const pos = new Float32Array(count * 12);
  const corner = new Float32Array(count * 8);
  const index: number[] = [];
  for (let i = 0; i < count; i++) {
    const at = [Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < 4; k++) {
      pos.set(at, (i * 4 + k) * 3);
      corner.set([k >> 1, (k & 1) * 2 - 1], (i * 4 + k) * 2);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("corner", new THREE.BufferAttribute(corner, 2));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCam: { value: new THREE.Vector3() },
      uStretch: { value: new THREE.Vector3() },
      uPower: { value: 0 },
      /** Kích thước khung vẽ, tính bằng điểm ảnh CSS. */
      uView: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: `attribute vec2 corner; uniform vec3 uCam,uStretch; uniform vec2 uView; varying float vA, vSide;
      const float S=90.;
      void main(){ vec3 rel=mod(position*S-uCam,S)-S*.5; float d=length(rel); vSide=corner.y;
        vA=smoothstep(S*.5,S*.3,d)*smoothstep(3.,9.,d)*(1.-corner.x*.92);
        vec4 a=projectionMatrix*viewMatrix*vec4(uCam+rel,1.), b=projectionMatrix*viewMatrix*vec4(uCam+rel+uStretch,1.);
        gl_Position=mix(a,b,corner.x);
        // Vệt có bề dày cố định trên màn hình, gần thì đậm hơn
        vec2 along=(b.xy/b.w-a.xy/a.w)*uView.xy; along=length(along)>.001?normalize(along):vec2(1.,0.);
        float thick=max(1.6,3.4-d*.045);
        gl_Position.xy+=vec2(-along.y,along.x)*corner.y*thick/uView.xy*gl_Position.w;
        if(a.w<.5||b.w<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform float uPower; varying float vA, vSide;
      void main(){ float a=vA*uPower*(1.-abs(vSide)*.75); gl_FragColor=vec4(vec3(.8,.76,1.)*a,a); }`,
  });
  const streaks = new THREE.Mesh(geometry, material);
  streaks.frustumCulled = false;
  return streaks;
}
