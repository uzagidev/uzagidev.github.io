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

export function makePlanet(style: PlanetStyle, detail: number) {
  const c = style.colors.map((x) => new THREE.Color(x));
  const uniforms = {
    c0: { value: c[0] }, c1: { value: c[1] }, c2: { value: c[2] }, c3: { value: c[3] },
    uAtm: { value: new THREE.Color(style.atmosphere) },
    uSun: { value: SUN },
    uTime: { value: 0 },
    uScale: { value: style.scale },
    uBands: { value: style.bands ?? 0 },
    uCraters: { value: style.craters ?? 0 },
    uSea: { value: style.sea ?? 0 },
    uClouds: { value: style.clouds ?? 0 },
    uBump: { value: style.bump ?? 1 },
  };
  const surface = new THREE.ShaderMaterial({
    defines: { OCT: detail },
    uniforms,
    vertexShader: `varying vec3 vP, vN, vW;
      void main(){ vP=normalize(position); vN=normalize(mat3(modelMatrix)*normal);
        vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NOISE}
      uniform vec3 c0,c1,c2,c3,uAtm,uSun; uniform float uTime,uScale,uBands,uCraters,uSea,uClouds,uBump;
      varying vec3 vP, vN, vW;
      float crater(vec3 p){ vec3 i=floor(p), f=fract(p); float h=0.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z);
          vec3 q=i+o; vec3 r=vec3(hash(q),hash(q+31.7),hash(q+71.3)); float s=.18+.26*hash(q+13.1);
          float d=length(o+r-f)/s; h+=smoothstep(1.25,1.,d)*smoothstep(.75,1.,d)*.6 - smoothstep(1.,.55,d)*.75; }
        return h; }
      void main(){
        vec3 p=vP*uScale; vec3 warp=vec3(fbm(p+3.1),fbm(p+17.4),fbm(p+41.));
        float land=fbm(p+warp*1.5);
        float band=.5+.5*sin(vP.y*15.+(warp.x-.5)*4.+(fbm(vec3(vP.x*3.,vP.y*20.,vP.z*3.))-.5)*3.);
        float h=mix(land,band,uBands);
        if(uCraters>0.) h+=uCraters*(crater(vP*3.2)*.16+crater(vP*7.5+9.)*.09);
        float sea=uSea>0. ? 1.-smoothstep(uSea-.012,uSea+.012,h) : 0.;
        vec3 col=mix(c0,c1,smoothstep(.18,.48,h)); col=mix(col,c2,smoothstep(.46,.6,h)); col=mix(col,c3,smoothstep(.6,.82,h));
        if(uSea>0.) col=mix(mix(c2,c3,smoothstep(uSea,uSea+.2,h)),mix(c0,c1,smoothstep(uSea-.22,uSea,h)),sea);
        // Độ gồ ghề suy từ đạo hàm màn hình của độ cao
        float relief=mix(h,uSea,sea)*uBump*(1.-uBands*.85);
        vec3 N=normalize(vN), dx=dFdx(vW), dy=dFdy(vW); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1);
        vec3 grad=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
        vec3 B=normalize(abs(det)*N-grad*RADIUS*.12);
        vec3 V=normalize(cameraPosition-vW);
        float day=smoothstep(-.15,.35,dot(N,uSun));
        float light=max(dot(B,uSun),0.)*day;
        float cl=0.;
        if(uClouds>0.){ vec3 q=vP*uScale*1.1+vec3(uTime*.012,0.,uTime*.008); cl=smoothstep(.52,.7,fbm(q+warp*.9+5.))*uClouds; }
        col=mix(col,vec3(1.,.96,.95),cl);
        vec3 lit=col*(light*1.35+vec3(.035,.025,.075));
        lit+=sea*(1.-cl)*pow(max(dot(reflect(-uSun,N),V),0.),40.)*.55*vec3(1.,.9,.8);
        float rim=pow(1.-max(dot(N,V),0.),3.);
        lit+=uAtm*rim*(day*.95+.06);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  surface.defines.RADIUS = style.radius.toFixed(2);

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
  return { group, ball, uniforms };
}

export function makeRing(inner: number, outer: number, planetRadius: number) {
  const geometry = new THREE.RingGeometry(inner, outer, 160, 1);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { uSun: { value: SUN }, uR: { value: planetRadius }, uA: { value: inner }, uB: { value: outer }, uC: { value: new THREE.Vector3() } },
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
