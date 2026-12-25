import * as THREE from "three";
import { GOLD, SHELL, TRIM } from "./finishes";
import type { Puppet, Pull } from "./puppet";
import { hoop, ring, turned, weave, type Point } from "../sculpt";
import { SIDES, type Bone } from "./skeleton";

const { lerp, smoothstep } = THREE.MathUtils;

export const HELMET: Point = [0.63, 0.54, 0.58];
const LIFT = 0.24;
const SHIFT = 0.01;
const SQUARE = 2.45;
const VISOR = { wide: 0.475, tall: 0.335, square: 2.7, drop: 0.02 };

function reach(x: number, y: number, z: number) {
  const [a, b, c] = HELMET;
  return (Math.abs(x / a) ** SQUARE + Math.abs(y / b) ** SQUARE + Math.abs(z / c) ** SQUARE) ** (-1 / SQUARE);
}

function front(x: number, y: number) {
  const [a, b, c] = HELMET;
  return c * Math.max(1 - Math.abs(x / a) ** SQUARE - Math.abs(y / b) ** SQUARE, 0) ** (1 / SQUARE);
}

function onShell(x: number, y: number, z: number, lift = 0): Point {
  const far = Math.hypot(x, y, z);
  const r = reach(x / far, y / far, z / far) + lift;
  return [(x / far) * r, (y / far) * r + LIFT, (z / far) * r + SHIFT];
}

function edge(angle: number, inset: number): [number, number] {
  const { wide, tall, square, drop } = VISOR;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const r = (Math.abs(c / wide) ** square + Math.abs(s / tall) ** square) ** (-1 / square) - inset;
  return [r * c, r * s - drop];
}

const shell = () =>
  weave(24, 72, (row, column) => {
    const [x, y] = edge(ring(column, 72), 0);
    const z = front(x, y);
    const start = Math.acos(z / Math.hypot(x, y, z)) + 0.03;
    const around = Math.atan2(y, x);
    const angle = lerp(start, Math.PI, row / 23);
    return onShell(Math.sin(angle) * Math.cos(around), Math.sin(angle) * Math.sin(around), Math.cos(angle));
  });

const frame = (outward: number, thick: number, tall: number) =>
  weave(9, 80, (row, column) => {
    const a = Math.PI - ring(row, 8);
    const [x, y] = edge(ring(column, 80), -outward - Math.cos(a) * thick);
    return [x, y + LIFT, front(x, y) + SHIFT + Math.sin(a) * tall];
  });

const stripe = (half: number, lift: number) => {
  const section: [number, number][] = [
    [-half, -0.01],
    [-half, lift * 0.5],
    [-half + 0.008, lift],
    [half - 0.008, lift],
    [half, lift * 0.5],
    [half, -0.01],
  ];
  return weave(26, section.length, (row, column) => {
    const angle = lerp(0.6, 3.75, row / 25);
    const [x, up] = section[section.length - 1 - column];
    return onShell(x, Math.sin(angle) * 0.56, Math.cos(angle) * 0.56, up);
  });
};

const EAR = { tall: 0.62, half: 0.125 };

const earSkin = (rows: [number, number][]) =>
  weave(rows.length, 36, (row, column) => {
    const angle = ring(column, 36);
    const [inset, z] = rows[row];
    const wide = (EAR.half - inset) * lerp(0.75, 1.05, (Math.sin(angle) + 1) / 2);
    return [Math.cos(angle) * wide, EAR.tall / 2 - 0.08 + Math.sin(angle) * (EAR.tall / 2 - inset), z];
  });

function makeCaps(doll: Puppet<Bone>, side: number) {
  const outward = (geometry: THREE.BufferGeometry, x: number) =>
    geometry.rotateZ((-side * Math.PI) / 2).translate(side * x, LIFT - 0.02, 0);
  const cap = turned([
    [0.17, 0],
    [0.17, 0.05],
    [0.16, 0.068],
    [0.14, 0.075],
    [0, 0.075],
  ]);
  const knob = turned([
    [0.1, 0],
    [0.1, 0.02],
    [0.09, 0.034],
    [0, 0.04],
  ]);
  doll.dress(outward(cap, 0.585), TRIM, "head", "head");
  doll.dress(outward(knob, 0.65), SHELL, "head", "head");
  doll.dress(outward(hoop({ radius: 0.1, thick: 0.01, tall: 0.012 }), 0.662), GOLD, "head", "head");
}

function makeEar(doll: Puppet<Bone>, root: Bone, tip: Bone) {
  const fold = (_: number, y: number): Pull<Bone> => {
    const far = smoothstep(y, 0.16, 0.44);
    return [
      [root, 1 - far],
      [tip, far],
    ];
  };
  const inner = earSkin([
    [EAR.half, -0.016],
    [0.075, -0.012],
    [0.048, 0.004],
  ]);
  const outer = earSkin([
    [0.048, 0.004],
    [0.038, 0.026],
    [0.022, 0.034],
    [0.008, 0.022],
    [0, 0],
    [0.008, -0.024],
    [0.03, -0.042],
    [0.07, -0.055],
    [EAR.half, -0.06],
  ]);
  doll.dress(inner, TRIM, fold, root);
  doll.dress(outer, SHELL, fold, root);
  const oval = (angle: number) => 1 / Math.hypot(Math.cos(angle) / 0.098, Math.sin(angle) / 0.062);
  const socket = hoop({ y: 0.005, radius: oval, thick: 0.02, tall: 0.03 }).translate(0, 0, -0.012);
  doll.dress(socket, TRIM, root, root);
}

export function makeHelmet(doll: Puppet<Bone>) {
  doll.dress(shell(), SHELL, "head", "head");
  doll.dress(stripe(0.05, 0.012), TRIM, "head", "head");
  doll.dress(frame(0.01, 0.042, 0.03), TRIM, "head", "head");
  doll.dress(frame(-0.03, 0.013, 0.034), GOLD, "head", "head");
  for (const [S, side] of SIDES) {
    makeCaps(doll, side);
    makeEar(doll, `ear${S}`, `tip${S}`);
  }
}

export function makeVisor() {
  const glass = weave(10, 60, (row, column) => {
    const s = row / 9;
    const [x, y] = edge(ring(column, 60), 0.02);
    const px = x * s;
    const py = (y + VISOR.drop) * s - VISOR.drop;
    return [px, py + LIFT, front(px, py) - 0.012 + 0.03 * (1 - s * s)];
  });
  const material = new THREE.ShaderMaterial({
    uniforms: { uOpen: { value: 1 }, uJoy: { value: 0 }, uLook: { value: new THREE.Vector2() } },
    vertexShader: `varying vec3 vN, vV; varying vec2 vP;
      void main(){ vP=position.xy-vec2(0.,${LIFT - VISOR.drop}); vec4 p=modelViewMatrix*vec4(position,1.);
        vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform float uOpen,uJoy; uniform vec2 uLook; varying vec3 vN, vV; varying vec2 vP;
      float bar(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float smile(vec2 p){ p.y+=.035; return (p.y>0.?abs(length(p)-.07):length(vec2(abs(p.x)-.07,p.y)))-.019; }
      float rim(vec2 p){ vec2 q=pow(abs(p)/vec2(.475,.335),vec2(2.7)); return pow(q.x+q.y,1./2.7); }
      void main(){
        vec3 N=normalize(vN), V=normalize(vV); float f=pow(1.-max(dot(N,V),0.),3.);
        vec3 c=mix(vec3(.012,.008,.045),vec3(.085,.06,.2),smoothstep(.05,-.36,vP.y+vP.x*.12));
        vec2 e=vP-uLook*vec2(.075,.05)-vec2(0.,-.01); e.x=abs(e.x)-.165;
        float tall=max(.108*uOpen,.012);
        float eye=mix(bar(e,vec2(.055,tall),min(.055,tall)),smile(e),uJoy);
        float w=fwidth(eye)+.0015, on=smoothstep(w,-w,eye);
        vec3 warm=mix(vec3(1.,.36,.07),vec3(1.,.74,.34),smoothstep(-.1,.09,e.y));
        c+=warm*(on*1.35+exp(-max(eye,0.)*24.)*.24);
        c+=vec3(1.,.2,.32)*exp(-dot((e-vec2(.075,-.125))*vec2(1.,1.5),(e-vec2(.075,-.125))*vec2(1.,1.5))*330.)*(.12+uJoy*.22);
        vec3 R=reflect(-V,N);
        vec2 g=vP+R.xy*.02; float a=atan(g.y/.335,g.x/.475), k=rim(g);
        float band=smoothstep(.70,.72,k)*smoothstep(.885,.865,k);
        float shine=band*(smoothstep(1.78,1.84,a)*smoothstep(2.62,2.56,a)+smoothstep(2.72,2.77,a)*smoothstep(2.95,2.9,a));
        c+=vec3(.55,.45,1.)*(f*.8+smoothstep(0.,.9,R.y)*.05)+vec3(.9,.9,1.)*shine*mix(.28,.6,smoothstep(2.9,1.8,a));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(glass, material);
}
