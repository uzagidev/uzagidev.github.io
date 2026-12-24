import * as THREE from "three";
import { content, type NamedThing } from "../content";

/** Nhãn hiện ngần này mili giây rồi tự tắt. */
const STAY = 4000;
/** Những chỗ có chữ, nhãn tránh đè lên. */
const TEXT = ".bar, main h1, main h2, main h3, main p, main li, .panel, form";

type Side = "right" | "left" | "above" | "below";

/** Nhãn tên bay theo vật vừa được bấm vào. */
export class NameTag {
  private readonly box = document.createElement("div");
  private object: THREE.Object3D | null = null;
  private radius = 1;
  /** Mốc thời gian nhãn sẽ tắt. */
  private until = 0;
  private side: Side | null = null;
  private readonly at = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.box.className = "name-tag";
    this.box.setAttribute("role", "status");
    canvas.after(this.box);
  }

  show(thing: NamedThing, object: THREE.Object3D, radius: number) {
    const { names } = content[document.documentElement.lang === "en" ? "en" : "vi"];
    const [name, note] = names[thing];
    const title = document.createElement("strong");
    title.textContent = name;
    this.box.replaceChildren(title, ...(note ? [Object.assign(document.createElement("span"), { textContent: note })] : []));
    this.object = object;
    this.radius = radius;
    this.until = performance.now() + STAY;
    this.side = null;
  }

  hide() {
    this.until = 0;
  }

  update(camera: THREE.PerspectiveCamera, width: number, height: number) {
    if (!this.object) return;
    this.object.getWorldPosition(this.at);
    const reach =
      ((this.radius / this.at.distanceTo(camera.position)) * height) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    this.at.project(camera);
    const x = ((this.at.x + 1) / 2) * width;
    const y = ((1 - this.at.y) / 2) * height;
    const seen = this.object.visible && this.at.z < 1 && x > 0 && x < width && y > 0 && y < height;
    if (performance.now() > this.until || !seen) {
      this.box.classList.remove("is-shown");
      this.object = null;
      return;
    }
    const { offsetWidth: w, offsetHeight: h } = this.box;
    const spots: Record<Side, [number, number]> = {
      right: [x + reach + 8, y - h / 2],
      left: [x - reach - 8 - w, y - h / 2],
      above: [x - w / 2, y - reach - h - 8],
      below: [x - w / 2, y + reach + 8],
    };
    // Chọn phía trống một lần lúc hiện ra, để nhãn không nhảy qua lại
    this.side ??= this.pickSide(spots, w, h, width, height);
    const left = THREE.MathUtils.clamp(spots[this.side][0], 10, Math.max(10, width - w - 10));
    const top = THREE.MathUtils.clamp(spots[this.side][1], 70, height - h - 10);
    this.box.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    this.box.classList.add("is-shown");
  }

  private pickSide(spots: Record<Side, [number, number]>, w: number, h: number, width: number, height: number): Side {
    const texts = [...document.querySelectorAll(TEXT)].map((el) => el.getBoundingClientRect());
    /** Phần diện tích nhãn đè lên chữ hoặc tràn khỏi màn hình. */
    const cost = ([left, top]: [number, number]) => {
      const inside =
        Math.max(0, Math.min(left + w, width) - Math.max(left, 0)) * Math.max(0, Math.min(top + h, height) - Math.max(top, 0));
      return texts.reduce(
        (sum, t) => {
          const across = Math.min(left + w, t.right) - Math.max(left, t.left);
          const down = Math.min(top + h, t.bottom) - Math.max(top, t.top);
          return across > 0 && down > 0 ? sum + across * down : sum;
        },
        w * h - inside,
      );
    };
    const sides = Object.keys(spots) as Side[];
    return sides.reduce((best, side) => (cost(spots[side]) < cost(spots[best]) - 1 ? side : best));
  }

  dispose() {
    this.box.remove();
  }
}
