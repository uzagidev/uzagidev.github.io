import * as THREE from "three";

export interface PlanetStyle {
  radius: number;
  /** Từ chỗ thấp nhất tới cao nhất. */
  colors: [string, string, string, string];
  atmosphere: string;
  scale: number;
  /** 0: lục địa, 1: dải khí kiểu sao Mộc. */
  bands?: number;
  craters?: number;
  /** Phần bề mặt dưới mực nước thì phẳng và bóng. */
  sea?: number;
  clouds?: number;
  bump?: number;
}

const NOISE = `
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<OCT;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

export const SUN = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();

const BAKE_VERTEX = "varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=vec4(position.xy,0.,1.); }";

/** Tính màu và pháp tuyến bề mặt cho từng điểm; chỉ chạy một lần khi dựng texture. */
const BAKE_FRAGMENT = `${NOISE}
  uniform vec3 c0,c1,c2,c3; uniform int uFace, uPass; uniform float uScale,uBands,uCraters,uSea,uBump,uTexel;
  varying vec2 vUv;
  vec3 direction(vec2 p){ float s=p.x,t=p.y;
    if(uFace==0) return vec3(1.,-t,-s); if(uFace==1) return vec3(-1.,-t,s);
    if(uFace==2) return vec3(s,1.,t); if(uFace==3) return vec3(s,-1.,-t);
    if(uFace==4) return vec3(s,-t,1.); return vec3(-s,-t,-1.); }
  float crater(vec3 p){ vec3 i=floor(p), f=fract(p); float h=0.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z);
      vec3 q=i+o; vec3 r=vec3(hash(q),hash(q+31.7),hash(q+71.3)); float s=.18+.26*hash(q+13.1);
      float d=length(o+r-f)/s; h+=smoothstep(1.3,1.,d)*smoothstep(.7,1.,d)*.6 - smoothstep(1.,.5,d)*.75; }
    return h; }
  vec3 warpAt(vec3 p){ return vec3(fbm(p+3.1),fbm(p+17.4),fbm(p+41.)); }
  float height(vec3 v){ vec3 p=v*uScale, w=warpAt(p); float h;
    if(uBands>0.){ float b=.5+.5*sin(v.y*15.+(w.x-.5)*4.+(fbm(vec3(v.x*3.,v.y*20.,v.z*3.))-.5)*3.); h=mix(fbm(p+w*1.5),b,uBands); }
    else h=fbm(p+w*1.5);
    if(uCraters>0.) h+=uCraters*(crater(v*3.2)*.16+crater(v*7.5+9.)*.09);
    return h; }
  float seaAt(float h){ return uSea>0. ? 1.-smoothstep(uSea-.008,uSea+.008,h) : 0.; }
  float relief(vec3 v){ float h=height(v); return mix(h,uSea,seaAt(h)); }
  void main(){ vec3 v=normalize(direction(vUv));
    if(uPass==2){ vec3 p=v*uScale*1.1; float c=smoothstep(.5,.72,fbm(p+warpAt(p)*1.4+5.)); gl_FragColor=vec4(c,c,c,1.); return; }
    if(uPass==1){ vec3 t=normalize(cross(v,abs(v.y)<.9?vec3(0,1,0):vec3(1,0,0))), b=cross(v,t); float e=uTexel*1.5;
      float h=relief(v); vec3 g=((relief(normalize(v+t*e))-h)*t+(relief(normalize(v+b*e))-h)*b)/e;
      gl_FragColor=vec4(normalize(v-g*uBump*.12)*.5+.5,1.); return; }
    float h=height(v), sea=seaAt(h);
    vec3 col=mix(c0,c1,smoothstep(.18,.48,h)); col=mix(col,c2,smoothstep(.46,.6,h)); col=mix(col,c3,smoothstep(.6,.82,h));
    if(uSea>0.) col=mix(mix(c2,c3,smoothstep(uSea,uSea+.2,h)),mix(c0,c1,smoothstep(uSea-.22,uSea,h)),sea);
    // Lưu căn bậc hai để vùng tối không bị phân dải ở 8 bit
    gl_FragColor=vec4(sqrt(col),sea); }`;

function cubeTarget(size: number) {
  return new THREE.WebGLCubeRenderTarget(size, {
    generateMipmaps: false,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
}

/**
 * Hành tinh có bề mặt được vẽ sẵn vào cube map. Lúc chạy chỉ còn đọc texture nên rất nhẹ.
 * Gọi bake() lặp lại, mỗi lần vẽ một mặt, cho tới khi trả về true.
 */
export function makePlanet(style: PlanetStyle, detail: number, size: number) {
  const c = style.colors.map((x) => new THREE.Color(x));
  const bakeMaterial = new THREE.ShaderMaterial({
    defines: { OCT: detail },
    depthTest: false,
    depthWrite: false,
    uniforms: {
      c0: { value: c[0] },
      c1: { value: c[1] },
      c2: { value: c[2] },
      c3: { value: c[3] },
      uFace: { value: 0 },
      uPass: { value: 0 },
      uTexel: { value: 2 / size },
      uScale: { value: style.scale },
      uBands: { value: style.bands ?? 0 },
      uCraters: { value: style.craters ?? 0 },
      uSea: { value: style.sea ?? 0 },
      uBump: { value: style.bump ?? 0 },
    },
    vertexShader: BAKE_VERTEX,
    fragmentShader: BAKE_FRAGMENT,
  });
  const color = cubeTarget(size);
  const targets = [{ pass: 0, target: color }];
  const normal = style.bump ? cubeTarget(size) : null;
  if (normal) targets.push({ pass: 1, target: normal });
  const clouds = style.clouds ? cubeTarget(size / 2) : null;
  if (clouds) targets.push({ pass: 2, target: clouds });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMaterial);
  quad.frustumCulled = false;
  const bakeCamera = new THREE.Camera();
  let step = 0;
  function bake(renderer: THREE.WebGLRenderer) {
    const total = targets.length * 6;
    if (step >= total) return true;
    const { pass, target } = targets[Math.floor(step / 6)];
    const face = step % 6;
    bakeMaterial.uniforms.uPass.value = pass;
    bakeMaterial.uniforms.uFace.value = face;
    target.texture.generateMipmaps = face === 5;
    renderer.setRenderTarget(target, face);
    renderer.render(quad, bakeCamera);
    renderer.setRenderTarget(null);
    if (++step < total) return false;
    bakeMaterial.dispose();
    quad.geometry.dispose();
    return true;
  }

  const uniforms = {
    uColor: { value: color.texture },
    uNormal: { value: normal?.texture ?? null },
    uCloudMap: { value: clouds?.texture ?? null },
    uClouds: { value: style.clouds ?? 0 },
    uAtm: { value: new THREE.Color(style.atmosphere) },
    uSun: { value: SUN },
    uTime: { value: 0 },
  };
  const surface = new THREE.ShaderMaterial({
    defines: { ...(normal && { BUMP: 1 }), ...(clouds && { CLOUDS: 1 }) },
    uniforms,
    vertexShader: `varying vec3 vP, vN, vW; varying mat3 vM;
      void main(){ vP=position; vM=mat3(modelMatrix); vN=vM*normal;
        vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform samplerCube uColor,uNormal,uCloudMap; uniform vec3 uAtm,uSun; uniform float uTime,uClouds;
      varying vec3 vP, vN, vW; varying mat3 vM;
      void main(){
        vec4 tex=textureCube(uColor,vP); vec3 col=tex.rgb*tex.rgb; float sea=tex.a;
        vec3 N=normalize(vN), B=N, V=normalize(cameraPosition-vW);
        #ifdef BUMP
          B=normalize(vM*(textureCube(uNormal,vP).xyz*2.-1.));
        #endif
        float cl=0.;
        #ifdef CLOUDS
          float a=uTime*.012; vec3 q=vec3(cos(a)*vP.x+sin(a)*vP.z,vP.y,cos(a)*vP.z-sin(a)*vP.x);
          cl=textureCube(uCloudMap,q).r*uClouds; col=mix(col,vec3(1.,.96,.95),cl); B=normalize(mix(B,N,cl));
        #endif
        float day=smoothstep(-.15,.35,dot(N,uSun));
        vec3 lit=col*(max(dot(B,uSun),0.)*day*1.35+vec3(.035,.025,.075));
        lit+=sea*(1.-cl)*pow(max(dot(reflect(-uSun,N),V),0.),40.)*.55*vec3(1.,.9,.8);
        lit+=uAtm*pow(1.-max(dot(N,V),0.),3.)*(day*.95+.06);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const group = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(style.radius, 96, 64), surface);
  group.add(ball);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(style.radius * 1.16, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uAtm: uniforms.uAtm, uSun: uniforms.uSun },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN, vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform vec3 uAtm,uSun; varying vec3 vN, vW;
        void main(){ vec3 V=normalize(cameraPosition-vW); float d=max(-dot(normalize(vN),V),0.);
          float a=pow(clamp(d/.52,0.,1.),3.2)*smoothstep(-.35,.6,dot(vN,uSun))*.6;
          gl_FragColor=vec4(uAtm*a,a*.4);
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(halo);
  const dispose = () => targets.forEach(({ target }) => target.dispose());
  return {
    group,
    ball,
    uniforms,
    bake,
    dispose,
    get baked() {
      return step >= targets.length * 6;
    },
  };
}

export function makeRing(inner: number, outer: number, planetRadius: number) {
  const geometry = new THREE.RingGeometry(inner, outer, 160, 1);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSun: { value: SUN },
      uR: { value: planetRadius },
      uA: { value: inner },
      uB: { value: outer },
      uC: { value: new THREE.Vector3() },
    },
    vertexShader: `varying vec2 vP; varying vec3 vW; void main(){ vP=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uSun,uC; uniform float uR,uA,uB; varying vec2 vP; varying vec3 vW;
      float h(float n){ return fract(sin(n*91.7)*4375.5); }
      float n1(float x){ float i=floor(x); return mix(h(i),h(i+1.),smoothstep(0.,1.,fract(x))); }
      void main(){ float t=(length(vP)-uA)/(uB-uA);
        float a=.35+.65*n1(t*26.)*(.5+.5*n1(t*90.));
        a*=smoothstep(0.,.06,t)*smoothstep(1.,.9,t)*(1.-.85*smoothstep(.025,.01,abs(t-.62)));
        // Bóng hành tinh đổ lên vành đai
        vec3 q=vW-uC; float along=dot(q,uSun); float away=length(q-uSun*along);
        float shade=along<0. ? smoothstep(uR*.94,uR*1.06,away) : 1.;
        vec3 c=mix(vec3(.95,.62,.36),vec3(.75,.62,.95),t);
        gl_FragColor=vec4(c*(.08+.85*shade),a*.85);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}
