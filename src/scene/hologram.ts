import * as THREE from "three";
import { content } from "../content";
import { canvasTexture } from "./props";

const W = 1024;
const H = 640;
const HUES = ["#8b5cff", "#ff9f5c", "#4fd8c4", "#6fa8ff"];

/** Ảnh giữ chỗ: khung một trang web, dùng khi dự án chưa có ảnh. */
function drawPlaceholder(ctx: CanvasRenderingContext2D, index: number) {
  const hue = HUES[index % HUES.length];
  const back = ctx.createLinearGradient(0, 0, W, H);
  back.addColorStop(0, "#241650");
  back.addColorStop(1, "#0d0826");
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);
  const box = (x: number, y: number, w: number, h: number, color: string, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
  };
  box(0, 0, W, 64, "#ffffff", 0.1);
  for (let i = 0; i < 3; i++) box(36 + i * 34, 24, 18, 18, i ? "#ffffff" : hue, i ? 0.35 : 1);
  // Mỗi dự án một bố cục để nhìn là biết đã đổi
  if (index % 4 === 0) {
    box(64, 128, 420, 44, "#ffffff", 0.9);
    [360, 400, 300].forEach((w, i) => box(64, 204 + i * 36, w, 16, "#ffffff", 0.35));
    box(64, 340, 170, 58, hue);
    box(560, 128, 400, 270, hue, 0.45);
    for (let i = 0; i < 3; i++) box(64 + i * 306, 450, 284, 130, "#ffffff", 0.13);
  } else if (index % 4 === 1) {
    box(0, 64, 210, H - 64, "#ffffff", 0.08);
    for (let i = 0; i < 6; i++) box(36, 112 + i * 52, 138, 16, i === 1 ? hue : "#ffffff", i === 1 ? 1 : 0.35);
    [180, 260, 220, 340, 300, 400, 360].forEach((h, i) => box(270 + i * 100, 570 - h, 62, h, hue, 0.4 + i * 0.09));
  } else if (index % 4 === 2) {
    for (let i = 0; i < 8; i++)
      box(64 + (i % 4) * 230, 124 + Math.floor(i / 4) * 236, 206, 210, i % 3 ? "#ffffff" : hue, i % 3 ? 0.16 : 0.75);
  } else {
    [0, 1, 2, 3].forEach((i) => {
      const own = i % 2;
      box(own ? 440 : 64, 116 + i * 118, own ? 520 : 460, 88, own ? hue : "#ffffff", own ? 0.7 : 0.16);
      box(own ? 476 : 100, 142 + i * 118, 300, 14, "#ffffff", 0.75);
      box(own ? 476 : 100, 168 + i * 118, 210, 14, "#ffffff", 0.4);
    });
  }
}

/** Phủ kín khung như object-fit: cover. */
function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const scale = Math.max(W / image.width, H / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.drawImage(image, (W - w) / 2, (H - h) / 2, w, h);
}

function makeScreen(image: string, index: number) {
  const texture = canvasTexture(W, H, (ctx) => drawPlaceholder(ctx, index));
  if (image) {
    const file = new Image();
    file.onload = () => {
      drawCover((texture.image as HTMLCanvasElement).getContext("2d")!, file);
      texture.needsUpdate = true;
    };
    file.src = image;
  }
  return texture;
}

const WIDTH = 9.2;
const HEIGHT = (WIDTH * H) / W;

/** Màn chiếu ảnh dự án, hắt ra từ cột mốc đang được chọn trên Mặt Trăng. */
export class Hologram {
  readonly group = new THREE.Group();
  /** Dự án đang hiện, -1 khi tắt. */
  active = -1;
  private readonly textures: (THREE.Texture | undefined)[] = content.vi.projects.map(() => undefined);
  private readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly corner = new THREE.Vector3();
  private power = 0;

  constructor() {
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(WIDTH, HEIGHT),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uMap: { value: null }, uPower: { value: 0 }, uTime: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `uniform sampler2D uMap; uniform float uPower,uTime; varying vec2 vUv;
          const vec2 S=vec2(16.,10.);
          void main(){ vec2 p=vUv*S;
            // Góc vát cùng kiểu với khung liên hệ
            float cut=.9; float d=min(min(min(p.x,S.x-p.x),min(p.y,S.y-p.y)),min((p.x+S.y-p.y-cut)*.7071,(S.x-p.x+p.y-cut)*.7071));
            if(d<0.) discard;
            // Mở màn: quét từ giữa ra, kèm lệch ngang như tín hiệu chập chờn
            float open=smoothstep(0.,.7,uPower); if(abs(vUv.y-.5)>.5*open+.004) discard;
            float unstable=1.-smoothstep(.5,1.,uPower);
            float row=floor(vUv.y*40.); float jitter=(fract(sin(row*91.3+floor(uTime*18.))*4375.5)-.5)*unstable*.12;
            vec3 c=texture2D(uMap,vec2(vUv.x+jitter,vUv.y)).rgb;
            float scan=.88+.12*sin(vUv.y*640.*.9);
            float sweep=smoothstep(.06,0.,abs(fract(uTime*.14)-1.+vUv.y))*.12;
            c=mix(c,vec3(.36,.22,1.)*dot(c,vec3(.3,.6,.1))*1.6,.07)*scan+vec3(.006,.003,.022)+sweep*vec3(.6,.5,1.);
            float edge=smoothstep(.13,.07,d); float glow=exp(-d*2.4)*.35;
            c=mix(c+glow*vec3(.4,.2,1.),vec3(.6,.38,1.)*1.25,edge);
            gl_FragColor=vec4(c,(.965+.035*edge)*smoothstep(0.,.25,uPower));
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.screen.renderOrder = 3;

    // Chùm sáng: hình chóp từ cột mốc tới bốn góc màn chiếu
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
        uniforms: { uPower: { value: 0 } },
        vertexShader:
          "attribute float along; varying float vA; void main(){ vA=along; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "uniform float uPower; varying float vA; void main(){ float a=mix(.45,.07,sqrt(vA))*uPower; gl_FragColor=vec4(vec3(.55,.36,1.)*a,a); }",
      }),
    );
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 2;
    this.group.add(this.screen, this.beam);
  }

  /**
   * @param project vị trí giữa các dự án (phần lẻ là đang chuyển)
   * @param near 0..1, 1 khi đang dừng ở Mặt Trăng
   */
  update(
    project: number,
    near: number,
    source: THREE.Vector3,
    at: THREE.Vector3,
    facing: THREE.Quaternion,
    size: number,
    clock: number,
    dt: number,
  ) {
    const index = Math.round(project);
    const settled = near * (1 - THREE.MathUtils.smoothstep(Math.abs(project - index), 0.08, 0.3));
    this.power = THREE.MathUtils.damp(this.power, settled, dt ? 7 : 1e6, dt || 1);
    this.group.visible = this.power > 0.01;
    this.active = this.power > 0.6 ? index : -1;
    if (!this.group.visible) return;
    const { uniforms } = this.screen.material;
    uniforms.uMap.value = this.texture(index);
    uniforms.uPower.value = this.power;
    uniforms.uTime.value = clock;
    this.beam.material.uniforms.uPower.value = this.power * (0.92 + 0.08 * Math.sin(clock * 23));
    this.screen.position.copy(at);
    this.screen.quaternion.copy(facing);
    this.screen.scale.setScalar(size);
    this.screen.updateMatrixWorld();
    const points = this.beam.geometry.getAttribute("position") as THREE.BufferAttribute;
    points.setXYZ(0, source.x, source.y, source.z);
    const open = Math.min(1, this.power / 0.7);
    this.corners(open).forEach((c, i) => points.setXYZ(i + 1, c.x, c.y, c.z));
    points.needsUpdate = true;
  }

  private texture(index: number) {
    return (this.textures[index] ??= makeScreen(content.vi.projects[index].image, index));
  }

  /** Chuẩn bị trước một ảnh còn thiếu và đưa lên card đồ hoạ; trả về false khi đã đủ. */
  warm(renderer: THREE.WebGLRenderer) {
    const index = this.textures.findIndex((t) => !t);
    if (index < 0) return false;
    renderer.initTexture(this.texture(index));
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

  /** Điểm trên màn hình (toạ độ -1..1) có nằm trong màn chiếu không. */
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
    this.textures.forEach((t) => t?.dispose());
  }
}
