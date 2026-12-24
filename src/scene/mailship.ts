import * as THREE from "three";
import { onCourierOrder, type CourierOrder } from "../courier";
import { add, mat } from "./props";
import { Ship } from "./ship";

const { smoothstep, lerp } = THREE.MathUtils;
const SIZE = 0.2;
const DEPTH = 7;
const RISE = 0.75;
const FLIGHT = 1.9;
const RETURN = 0.55;

/**
 * Phi thuyền nhỏ chở thư. Chạy theo thời gian chứ không theo vị trí cuộn;
 * mọi toạ độ nằm trong hệ camera nên không phụ thuộc cảnh phía sau.
 */
export class MailShip {
  private readonly ship = new Ship();
  private phase: "idle" | "rise" | "launch" | "return" = "idle";
  private age = 0;
  private next: "launch" | "cancel" | null = null;
  private button = new DOMRect();
  private readonly start = new THREE.Vector3();
  private readonly hover = new THREE.Vector3();
  private readonly path = new THREE.CubicBezierCurve3();
  private readonly at = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly facing = new THREE.Quaternion();
  private readonly matrix = new THREE.Matrix4();
  private readonly unsubscribe: () => void;

  constructor(
    scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly canvas: HTMLCanvasElement,
  ) {
    // Lá thư ngồi ở ghế lái
    const letter = new THREE.Group();
    add(letter, new THREE.BoxGeometry(0.86, 0.58, 0.05), mat("#fffaf0", 0.7));
    for (const s of [-1, 1]) {
      const fold = add(letter, new THREE.BoxGeometry(0.52, 0.035, 0.02), mat("#7f3dff", 0.5), s * 0.21, 0.13, 0.035);
      fold.rotation.z = s * 0.55;
    }
    letter.position.set(0, 1.2, 0.3);
    this.ship.group.add(letter);
    this.ship.group.visible = false;
    scene.add(this.ship.group);
    this.unsubscribe = onCourierOrder((order) => this.receive(order));
  }

  get object() {
    return this.ship.group;
  }

  private receive(order: CourierOrder) {
    if (order.type === "hold") {
      this.button = order.from;
      this.phase = "rise";
      this.age = 0;
      this.next = null;
    } else if (this.phase === "rise") {
      this.next = order.type;
    }
  }

  /** Điểm trong hệ camera nằm đúng dưới một điểm trên màn hình. */
  private fromScreen(x: number, y: number, depth: number, out: THREE.Vector3) {
    out.set((x / this.canvas.clientWidth) * 2 - 1, 1 - (y / this.canvas.clientHeight) * 2, 0.5);
    out.applyMatrix4(this.camera.projectionMatrixInverse);
    return out.multiplyScalar(-depth / out.z);
  }

  private stop() {
    this.phase = "idle";
    this.ship.group.visible = false;
    this.canvas.style.zIndex = "";
  }

  update(dt: number, clock: number, motion: number) {
    if (this.phase === "idle") return;
    if (!motion) return this.stop();
    const { group } = this.ship;
    if (!group.visible) {
      const x = this.button.left + this.button.width / 2;
      const y = this.button.top + this.button.height / 2;
      this.fromScreen(x, y, DEPTH, this.start);
      this.fromScreen(x, y - 105, DEPTH, this.hover);
      group.visible = true;
      // Đưa cảnh lên trước form để phi thuyền bay ngang qua chữ
      this.canvas.style.zIndex = "3";
    }
    this.age += dt;
    let size = SIZE;
    let thrust = 0.35;

    if (this.phase === "rise") {
      const k = smoothstep(this.age / RISE, 0, 1);
      this.at.lerpVectors(this.start, this.hover, k);
      this.at.y += Math.sin(clock * 5) * 0.035 * k;
      size *= k;
      this.facing.setFromEuler(new THREE.Euler(0.35, lerp(-2.6, -0.65, k), Math.sin(clock * 3) * 0.06));
      if (this.age >= RISE && this.next) {
        this.phase = this.next === "launch" ? "launch" : "return";
        this.age = 0;
        this.path.v0.copy(this.at);
        // Lùi lấy đà rồi lao vào khoảng trời phía xa
        this.path.v1.copy(this.at).add(this.ahead.set(1.1, -0.9, 1.6));
        this.path.v2.copy(this.at).add(this.ahead.set(0.4, 1.2, -9));
        this.fromScreen(this.canvas.clientWidth * 0.36, this.canvas.clientHeight * 0.1, 110, this.path.v3);
      }
    }
    if (this.phase === "launch") {
      const raw = Math.min(this.age / FLIGHT, 1);
      const k = raw ** 2.4;
      this.path.getPoint(k, this.at);
      this.path.getPoint(Math.min(k + 0.02, 1), this.ahead);
      if (raw < 0.97) {
        // Mũi tàu (+z) hướng theo đường bay
        this.matrix.lookAt(this.ahead, this.at, THREE.Object3D.DEFAULT_UP);
        const heading = new THREE.Quaternion().setFromRotationMatrix(this.matrix);
        heading.multiply(new THREE.Quaternion().setFromAxisAngle(this.ahead.set(0, 0, 1), Math.sin(raw * Math.PI) * 0.9));
        this.facing.slerp(heading, smoothstep(raw, 0.02, 0.4));
      }
      size *= (1 + raw * 1.5) * (1 - smoothstep(raw, 0.93, 1));
      thrust = lerp(0.7, 2.4, smoothstep(raw, 0.1, 0.4));
      if (raw >= 1) return this.stop();
    } else if (this.phase === "return") {
      const k = smoothstep(this.age / RETURN, 0, 1);
      this.at.lerpVectors(this.path.v0, this.start, k);
      size *= 1 - k;
      if (this.age >= RETURN) return this.stop();
    }

    group.position.copy(this.at).applyMatrix4(this.camera.matrixWorld);
    group.quaternion.copy(this.camera.quaternion).multiply(this.facing);
    group.scale.setScalar(Math.max(size, 0.0001));
    this.ship.update(thrust, 0, 0, clock);
  }

  dispose() {
    this.unsubscribe();
    this.stop();
  }
}
