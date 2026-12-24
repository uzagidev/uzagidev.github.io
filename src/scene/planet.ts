import * as THREE from "three";

export type PlanetKind = "earth" | "moon" | "mars" | "enceladus" | "saturn";

interface PlanetStyle {
  radius: number;
  /** Màu và độ mạnh của quầng khí quyển. */
  atmosphere: string;
  glow: number;
  /** Độ gồ ghề; 0 là hành tinh khí, không cần pháp tuyến. */
  bump: number;
  /** Mỗi mặt chia thành tiles x tiles ô khi vẽ; bề mặt tính toàn bằng công thức thì nặng nên chia nhỏ. */
  tiles: number;
  /** Ảnh bản đồ trong public/textures: màu, độ cao, mây. */
  maps?: string[];
}

const STYLES: Record<PlanetKind, PlanetStyle> = {
  earth: { radius: 9, atmosphere: "#5aa9ff", glow: 1, bump: 0.6, tiles: 1, maps: ["earth", "earth-height", "earth-clouds"] },
  moon: { radius: 12, atmosphere: "#8f98a8", glow: 0.12, bump: 0.46, tiles: 1, maps: ["moon", "moon-height"] },
  mars: { radius: 9, atmosphere: "#e0a07c", glow: 0.45, bump: 1, tiles: 4 },
  enceladus: { radius: 8, atmosphere: "#a9d4ff", glow: 0.25, bump: 0.9, tiles: 4 },
  saturn: { radius: 5.86, atmosphere: "#f0d9a8", glow: 0.35, bump: 0, tiles: 2 },
};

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
  uniform int uFace, uPass; uniform float uBump,uTexel; uniform sampler2D uMap,uHeight,uCloudSource;
  varying vec2 vUv;
  vec3 direction(vec2 p){ float s=p.x,t=p.y;
    if(uFace==0) return vec3(1.,-t,-s); if(uFace==1) return vec3(-1.,-t,s);
    if(uFace==2) return vec3(s,1.,t); if(uFace==3) return vec3(s,-1.,-t);
    if(uFace==4) return vec3(s,-t,1.); return vec3(-s,-t,-1.); }
  // Hướng trên mặt cầu -> toạ độ bản đồ kinh vĩ
  vec2 lonLat(vec3 v){ return vec2(fract(atan(v.z,-v.x)/6.2831853),.5-asin(clamp(v.y,-1.,1.))/3.14159265); }
  vec3 rgb(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  #if defined(MARS) || defined(ENCELADUS)
  float crater(vec3 p){ vec3 i=floor(p), f=fract(p); float h=0.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z);
      vec3 q=i+o; vec3 r=vec3(hash(q),hash(q+31.7),hash(q+71.3)); float s=.12+.3*hash(q+13.1);
      float d=length(o+r-f)/s; h+=smoothstep(1.3,1.,d)*smoothstep(.7,1.,d)*.5 - smoothstep(1.,.5,d)*.75; }
    return h; }
  vec3 warpAt(vec3 p){ return vec3(fbm(p+3.1),fbm(p+17.4),fbm(p+41.)); }
  #endif

  #if defined(MOON)
    // Nội suy bậc ba: bản đồ độ cao thưa hơn bề mặt, nội suy thường sẽ lộ ô vuông
    float smoothMap(vec2 uv){ vec2 size=vec2(1024.,512.); vec2 p=uv*size-.5, i=floor(p), f=p-i;
      vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w3=f*f*f/6., w2=1.-w0-w1-w3;
      vec2 g0=w0+w1, g1=w2+w3; vec2 a=(i-.5+w1/g0)/size, b=(i+1.5+w3/g1)/size;
      return g0.y*(g0.x*textureLod(uHeight,a,0.).r+g1.x*textureLod(uHeight,vec2(b.x,a.y),0.).r)
        +g1.y*(g0.x*textureLod(uHeight,vec2(a.x,b.y),0.).r+g1.x*textureLod(uHeight,b,0.).r); }
    float height(vec3 v){ return smoothMap(lonLat(v)); }
    vec4 surface(vec3 v){ float c=pow(textureLod(uMap,lonLat(v),0.).r,2.5); return vec4(c*1.85*vec3(1.,.975,.94),0.); }
  #elif defined(EARTH)
    float height(vec3 v){ return textureLod(uHeight,lonLat(v),0.).r*.75; }
    vec4 surface(vec3 v){ vec3 t=textureLod(uMap,lonLat(v),0.).rgb;
      float sea=smoothstep(.03,.075,t.b-t.r)*smoothstep(.55,.4,t.r);
      vec3 c=pow(t,vec3(2.2)); return vec4(mix(c*1.35,c*1.5+vec3(.004,.022,.075),sea),sea); }
  #elif defined(SATURN)
    float height(vec3 v){ return 0.; }
    vec4 surface(vec3 v){ float y=v.y+(fbm(v*vec3(5.,16.,5.))-.5)*.022;
      float wide=noise(vec3(y*7.+3.,1.7,4.2)), fine=noise(vec3(y*34.,8.1,2.6)), hair=noise(vec3(y*95.,3.3,9.4));
      float h=wide*.55+fine*.3+hair*.15;
      vec3 c=mix(rgb(176.,140.,94.),rgb(214.,182.,130.),smoothstep(.2,.45,h));
      c=mix(c,rgb(238.,216.,172.),smoothstep(.42,.62,h)); c=mix(c,rgb(248.,236.,206.),smoothstep(.62,.8,h));
      return vec4(mix(c,rgb(150.,138.,112.),smoothstep(.72,1.,abs(v.y))*.6),0.); }
  #elif defined(ENCELADUS)
    // Các vết nứt băng chạy dài, lộ lớp băng xanh bên dưới
    float crack(vec3 v){ vec3 p=v*2.2+warpAt(v*2.)*.9; float a=abs(fbm(p)-.5), b=abs(fbm(p*2.3+9.)-.5);
      return max(smoothstep(.022,.0,a),smoothstep(.016,.0,b)*.6); }
    float height(vec3 v){ return fbm(v*6.)*.22+fbm(v*26.)*.07+crater(v*5.)*.05-crack(v)*.09; }
    vec4 surface(vec3 v){ vec3 c=mix(rgb(142.,164.,190.),rgb(206.,220.,234.),smoothstep(.3,.7,fbm(v*4.+warpAt(v*3.))));
      return vec4(mix(c,rgb(58.,126.,178.),crack(v)*.75),0.); }
  #else
    float height(vec3 v){ vec3 p=v*2.1; return fbm(p*1.6+warpAt(p)*1.6)*.55+fbm(v*13.)*.16+crater(v*4.)*.07+crater(v*10.+5.)*.045; }
    vec4 surface(vec3 v){ vec3 p=v*1.5, w=warpAt(p); float dust=fbm(v*7.+w*2.);
      // Vùng bụi sáng, cao nguyên cam và các mảng bazan sẫm
      vec3 c=mix(rgb(158.,84.,56.),rgb(204.,142.,104.),smoothstep(.35,.65,dust));
      float dark=smoothstep(.5,.62,fbm(p*1.3+w*1.9+8.)); c=mix(c,rgb(82.,50.,42.),dark*.78);
      c*=.82+.36*fbm(v*22.);
      float cap=smoothstep(.945,.965,abs(v.y)+(fbm(v*9.)-.5)*.09); return vec4(mix(c,rgb(244.,238.,232.),cap),0.); }
  #endif

  void main(){ vec3 v=normalize(direction(vUv));
    if(uPass==2){ float c=textureLod(uCloudSource,lonLat(v),0.).r; gl_FragColor=vec4(c,c,c,1.); return; }
    if(uPass==1){ vec3 t=normalize(cross(v,abs(v.y)<.9?vec3(0,1,0):vec3(1,0,0))), b=cross(v,t); float e=uTexel*1.5;
      float h=height(v); vec3 g=((height(normalize(v+t*e))-h)*t+(height(normalize(v+b*e))-h)*b)/e;
      gl_FragColor=vec4(normalize(v-g*uBump*.12)*.5+.5,1.); return; }
    vec4 s=surface(v);
    // Lưu căn bậc hai để vùng tối không bị phân dải ở 8 bit
    gl_FragColor=vec4(sqrt(clamp(s.rgb,0.,1.)),s.a); }`;

/** Tải và giải mã ảnh ngoài luồng chính để không khựng hình. */
async function loadMap(name: string) {
  const response = await fetch(`${import.meta.env.BASE_URL}textures/${name}.webp`);
  if (!response.ok) throw new Error(`Không tải được ${name}`);
  const texture = new THREE.Texture(
    await createImageBitmap(await response.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }),
  );
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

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
 * Gọi prepare() một lần, rồi gọi bake() lặp lại, mỗi lần vẽ một ô, cho tới khi baked.
 */
export function makePlanet(kind: PlanetKind, detail: number, size: number, maps = STYLES[kind].maps) {
  const style = STYLES[kind];
  const bakeMaterial = new THREE.ShaderMaterial({
    defines: { OCT: detail, [kind.toUpperCase()]: 1 },
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uFace: { value: 0 },
      uPass: { value: 0 },
      uTexel: { value: 2 / size },
      uBump: { value: style.bump },
      uMap: { value: null },
      uHeight: { value: null },
      uCloudSource: { value: null },
    },
    vertexShader: BAKE_VERTEX,
    fragmentShader: BAKE_FRAGMENT,
  });
  const color = cubeTarget(size);
  const targets = [{ pass: 0, target: color }];
  const normal = style.bump ? cubeTarget(size) : null;
  if (normal) targets.push({ pass: 1, target: normal });
  const clouds = kind === "earth" ? cubeTarget(size) : null;
  if (clouds) targets.push({ pass: 2, target: clouds });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMaterial);
  quad.frustumCulled = false;
  const bakeCamera = new THREE.Camera();

  let sources: THREE.Texture[] = [];
  let ready = false;
  let preparing: Promise<void> | undefined;
  /** Tải bản đồ và biên dịch shader ở nền. Tải lỗi thì hành tinh không hiện nhưng trang vẫn chạy. */
  function prepare(renderer: THREE.WebGLRenderer) {
    return (preparing ??= Promise.all([Promise.all((maps ?? []).map(loadMap)), renderer.compileAsync(quad, bakeCamera)]).then(
      ([textures]) => {
        sources = textures;
        const slots = ["uMap", "uHeight", "uCloudSource"];
        textures.forEach((t, i) => (bakeMaterial.uniforms[slots[i]].value = t));
        ready = true;
      },
      (error) => console.warn(error),
    ));
  }

  const { tiles } = style;
  const perFace = tiles * tiles;
  const total = targets.length * 6 * perFace;
  let step = 0;
  function bake(renderer: THREE.WebGLRenderer) {
    if (step >= total) return;
    const { pass, target } = targets[Math.floor(step / (6 * perFace))];
    const face = Math.floor(step / perFace) % 6;
    const tile = step % perFace;
    const side = Math.ceil(size / tiles);
    bakeMaterial.uniforms.uPass.value = pass;
    bakeMaterial.uniforms.uFace.value = face;
    target.scissorTest = true;
    target.scissor.set((tile % tiles) * side, Math.floor(tile / tiles) * side, side, side);
    target.texture.generateMipmaps = face === 5 && tile === perFace - 1;
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.setRenderTarget(target, face);
    renderer.render(quad, bakeCamera);
    renderer.setRenderTarget(null);
    renderer.autoClear = autoClear;
    if (++step < total) return;
    bakeMaterial.dispose();
    sources.forEach((t) => t.dispose());
    quad.geometry.dispose();
  }

  const uniforms = {
    uColor: { value: color.texture },
    uNormal: { value: normal?.texture ?? null },
    uCloudMap: { value: clouds?.texture ?? null },
    uAtm: { value: new THREE.Color(style.atmosphere).multiplyScalar(style.glow) },
    uSun: { value: SUN },
    uTime: { value: 0 },
  };
  const surface = new THREE.ShaderMaterial({
    defines: {
      ...(normal && { BUMP: 1 }),
      ...(clouds && { CLOUDS: 1 }),
      ...(kind === "moon" && { DUST: 1 }),
      ...(kind === "saturn" && { RINGS: 1, RADIUS: style.radius.toFixed(3) }),
    },
    uniforms,
    vertexShader: `varying vec3 vP, vN, vW, vC, vPole; varying mat3 vM;
      void main(){ vC=modelMatrix[3].xyz; vPole=normalize(modelMatrix[1].xyz); vP=position; vM=mat3(modelMatrix); vN=vM*normal;
        vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform samplerCube uColor,uNormal,uCloudMap; uniform vec3 uAtm,uSun; uniform float uTime;
      varying vec3 vP, vN, vW, vC, vPole; varying mat3 vM;
      float band(float r,float a,float b){ return smoothstep(a-.015,a+.015,r)*smoothstep(b+.015,b-.015,r); }
      void main(){
        vec4 tex=textureCube(uColor,vP); vec3 col=tex.rgb*tex.rgb; float sea=tex.a;
        vec3 N=normalize(vN), B=N, V=normalize(cameraPosition-vW);
        #ifdef BUMP
          B=normalize(vM*(textureCube(uNormal,vP).xyz*2.-1.));
        #endif
        float cl=0.;
        #ifdef CLOUDS
          float a=uTime*.006; vec3 q=vec3(cos(a)*vP.x+sin(a)*vP.z,vP.y,cos(a)*vP.z-sin(a)*vP.x);
          cl=textureCube(uCloudMap,q).r*.9; col=mix(col,vec3(.95,.97,1.),cl); B=normalize(mix(B,N,cl));
        #endif
        float day=smoothstep(-.15,.35,dot(N,uSun));
        #ifdef RINGS
          // Bóng vành đai đổ lên hành tinh: dò theo tia nắng tới mặt phẳng vành
          vec3 p=vW-vC; float s=-dot(p,vPole)/dot(uSun,vPole); float r=length(p+uSun*s)/RADIUS;
          float cover=band(r,1.24,1.53)*.2+band(r,1.53,1.95)*.85+band(r,2.03,2.27)*.55;
          day*=1.-cover*step(0.,s);
        #endif
        float sun=max(dot(B,uSun),0.); vec3 ambient=vec3(.018,.018,.035);
        #ifdef DUST
          // Bụi Mặt Trăng hắt sáng gần như đều, không tối dần về rìa như bề mặt thường
          sun=pow(sun,.7); ambient=vec3(.05,.052,.075);
        #endif
        vec3 lit=col*(sun*day*1.5+ambient);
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
    halo,
    uniforms,
    bake,
    prepare,
    dispose,
    /** Đã đủ dữ liệu để gọi bake(). */
    get ready() {
      return ready;
    },
    get baked() {
      return step >= total;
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
      float band(float t,float a,float b){ return smoothstep(a-.006,a+.006,t)*smoothstep(b+.006,b-.006,t); }
      void main(){ float t=(length(vP)-uA)/(uB-uA);
        // Vành C mờ, vành B sáng, khe Cassini, vành A có khe Encke
        float grain=.72+.28*n1(t*70.)*(.6+.4*n1(t*240.));
        float a=band(t,0.,.28)*.2+band(t,.28,.69)*(.72+.26*n1(t*32.))+band(t,.69,.765)*.05+band(t,.765,1.)*.62*(1.-.8*band(t,.94,.952));
        a*=grain;
        // Bóng hành tinh đổ lên vành đai
        vec3 q=vW-uC; float along=dot(q,uSun); float away=length(q-uSun*along);
        float shade=along<0. ? smoothstep(uR*.94,uR*1.06,away) : 1.;
        vec3 c=mix(vec3(.5,.4,.29),vec3(.86,.74,.56),smoothstep(.15,.45,t)); c=mix(c,vec3(.68,.62,.54),smoothstep(.69,.77,t));
        gl_FragColor=vec4(c*(.05+.95*shade),a);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}
