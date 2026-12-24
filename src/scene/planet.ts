import * as THREE from "three";

export type PlanetKind = "earth" | "moon" | "mars" | "enceladus" | "saturn";

interface PlanetStyle {
  radius: number;
  /** Màu và độ mạnh của quầng khí quyển. */
  atmosphere: string;
  glow: number;
  /** Độ gồ ghề; 0 là hành tinh khí, không cần pháp tuyến. */
  bump: number;
  /** Ảnh bản đồ trong public/textures: màu, độ cao, mây. */
  maps: string[];
}

const STYLES: Record<PlanetKind, PlanetStyle> = {
  earth: { radius: 9, atmosphere: "#5aa9ff", glow: 1, bump: 0.45, maps: ["earth", "earth-height", "earth-clouds"] },
  moon: { radius: 12, atmosphere: "#8f98a8", glow: 0.12, bump: 0.46, maps: ["moon", "moon-height"] },
  mars: { radius: 9, atmosphere: "#ff9c86", glow: 0.6, bump: 0.46, maps: ["mars", "mars-height"] },
  enceladus: { radius: 8, atmosphere: "#a9d4ff", glow: 0.25, bump: 0.27, maps: ["enceladus", "enceladus-height"] },
  saturn: { radius: 5.86, atmosphere: "#f0d9a8", glow: 0.35, bump: 0, maps: ["saturn"] },
};

export const SUN = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();

const BAKE_VERTEX = "varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=vec4(position.xy,0.,1.); }";

/** Chuyển ảnh kinh vĩ thành cube map màu và pháp tuyến; chỉ chạy một lần khi dựng texture. */
const BAKE_FRAGMENT = `
  uniform int uFace, uPass; uniform float uBump,uTexel; uniform sampler2D uMap,uHeight,uCloudSource;
  varying vec2 vUv;
  vec3 direction(vec2 p){ float s=p.x,t=p.y;
    if(uFace==0) return vec3(1.,-t,-s); if(uFace==1) return vec3(-1.,-t,s);
    if(uFace==2) return vec3(s,1.,t); if(uFace==3) return vec3(s,-1.,-t);
    if(uFace==4) return vec3(s,-t,1.); return vec3(-s,-t,-1.); }
  // Hướng trên mặt cầu -> toạ độ bản đồ kinh vĩ
  vec2 lonLat(vec3 v){ return vec2(fract(atan(v.z,-v.x)/6.2831853),.5-asin(clamp(v.y,-1.,1.))/3.14159265); }
  // Nội suy bậc ba: bản đồ độ cao thưa hơn bề mặt, nội suy thường sẽ lộ ô vuông
  float height(vec3 v){ vec2 size=vec2(textureSize(uHeight,0)), p=lonLat(v)*size-.5, i=floor(p), f=p-i;
    vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w3=f*f*f/6., w2=1.-w0-w1-w3;
    vec2 g0=w0+w1, g1=w2+w3; vec2 a=(i-.5+w1/g0)/size, b=(i+1.5+w3/g1)/size;
    return g0.y*(g0.x*textureLod(uHeight,a,0.).r+g1.x*textureLod(uHeight,vec2(b.x,a.y),0.).r)
      +g1.y*(g0.x*textureLod(uHeight,vec2(a.x,b.y),0.).r+g1.x*textureLod(uHeight,b,0.).r); }
  vec4 surface(vec3 v){ vec3 t=textureLod(uMap,lonLat(v),0.).rgb;
    #if defined(MOON)
      return vec4(pow(t.r,2.5)*1.85*vec3(1.,.975,.94),0.);
    #elif defined(EARTH)
      float sea=smoothstep(.03,.075,t.b-t.r)*smoothstep(.55,.4,t.r);
      vec3 c=pow(t,vec3(2.2)); return vec4(mix(c*1.35,c*1.5+vec3(.004,.022,.075),sea),sea);
    #elif defined(MARS)
      // Dịu màu cam và kéo các mảng lại gần nhau cho giống lớp bụi phủ
      vec3 c=t*t; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.74);
      c=mix(c,vec3(.36,.17,.115),.4*(1.-smoothstep(.45,.75,l)));
      return vec4(c*vec3(.88,.66,.6),0.);
    #else
      return vec4(t*t,0.);
    #endif
  }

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
 * Gọi prepare() một lần, rồi gọi bake() lặp lại, mỗi lần vẽ một mặt, cho tới khi baked.
 */
export function makePlanet(kind: PlanetKind, size: number, maps = STYLES[kind].maps) {
  const style = STYLES[kind];
  const bakeMaterial = new THREE.ShaderMaterial({
    defines: { [kind.toUpperCase()]: 1 },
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
  let failed = false;
  let preparing: Promise<void> | undefined;
  /** Tải bản đồ và biên dịch shader ở nền. Tải lỗi thì hành tinh không hiện nhưng trang vẫn chạy. */
  function prepare(renderer: THREE.WebGLRenderer) {
    return (preparing ??= Promise.all([Promise.all(maps.map(loadMap)), renderer.compileAsync(quad, bakeCamera)]).then(
      ([textures]) => {
        sources = textures;
        const slots = ["uMap", "uHeight", "uCloudSource"];
        textures.forEach((t, i) => (bakeMaterial.uniforms[slots[i]].value = t));
        ready = true;
      },
      (error) => {
        console.warn(error);
        failed = true;
      },
    ));
  }

  const total = targets.length * 6;
  let step = 0;
  function bake(renderer: THREE.WebGLRenderer) {
    if (step >= total) return;
    const { pass, target } = targets[Math.floor(step / 6)];
    const face = step % 6;
    bakeMaterial.uniforms.uPass.value = pass;
    bakeMaterial.uniforms.uFace.value = face;
    target.texture.generateMipmaps = face === 5;
    renderer.setRenderTarget(target, face);
    renderer.render(quad, bakeCamera);
    renderer.setRenderTarget(null);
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
      ...(kind === "mars" && { WARM: 1 }),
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
        #ifdef WARM
          // Phần khuất nắng ngả tím theo nền trời của trang
          ambient=vec3(.07,.045,.15);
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
    get failed() {
      return failed;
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
