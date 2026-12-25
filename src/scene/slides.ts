import type { Texture, WebGLRenderer } from "three";
import { canvasTexture } from "./props";

export const WIDE = 1024;
export const HIGH = 640;

function drawSample(ctx: CanvasRenderingContext2D, hue: string, layout: number) {
  const back = ctx.createLinearGradient(0, 0, WIDE, HIGH);
  back.addColorStop(0, "#2c2552");
  back.addColorStop(1, "#110d26");
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, WIDE, HIGH);
  const box = (x: number, y: number, w: number, h: number, color: string, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
  };
  box(0, 0, WIDE, 64, "#ffffff", 0.1);
  for (let i = 0; i < 3; i++) box(36 + i * 34, 24, 18, 18, i ? "#ffffff" : hue, i ? 0.35 : 1);
  if (layout === 0) {
    box(64, 128, 420, 44, "#ffffff", 0.9);
    [360, 400, 300].forEach((w, i) => box(64, 204 + i * 36, w, 16, "#ffffff", 0.35));
    box(64, 340, 170, 58, hue);
    box(560, 128, 400, 270, hue, 0.45);
    for (let i = 0; i < 3; i++) box(64 + i * 306, 450, 284, 130, "#ffffff", 0.13);
  } else if (layout === 1) {
    box(0, 64, 210, HIGH - 64, "#ffffff", 0.08);
    for (let i = 0; i < 6; i++) box(36, 112 + i * 52, 138, 16, i === 1 ? hue : "#ffffff", i === 1 ? 1 : 0.35);
    [180, 260, 220, 340, 300, 400, 360].forEach((h, i) => box(270 + i * 100, 570 - h, 62, h, hue, 0.4 + i * 0.09));
  } else if (layout === 2) {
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

function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const scale = Math.max(WIDE / image.width, HIGH / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, (WIDE - w) / 2, (HIGH - h) / 2, w, h);
  ctx.fillStyle = "rgb(16 10 40 / 0.18)";
  ctx.fillRect(0, 0, WIDE, HIGH);
}

export class Slides {
  private readonly photos: Texture[] = [];
  private readonly waiting: Texture[] = [];
  private sample?: Texture;

  constructor(
    images: string[],
    private readonly hue: string,
    private readonly order: number,
  ) {
    void this.load(images);
  }

  private async load(images: string[]) {
    for (const src of images) {
      const file = new Image();
      file.fetchPriority = "low";
      file.src = src;
      try {
        await file.decode();
        this.waiting.push(canvasTexture(WIDE, HIGH, (ctx) => drawCover(ctx, file)));
      } catch {
        console.warn("Không mở được ảnh dự án:", src);
      }
    }
  }

  upload(renderer: WebGLRenderer) {
    const photo = this.waiting.shift();
    if (!photo) return false;
    renderer.initTexture(photo);
    this.photos.push(photo);
    return true;
  }

  at(turn: number) {
    if (this.photos.length) return this.photos[turn % this.photos.length];
    return (this.sample ??= canvasTexture(WIDE, HIGH, (ctx) => drawSample(ctx, this.hue, this.order % 4)));
  }

  dispose() {
    [this.sample, ...this.photos, ...this.waiting].forEach((texture) => texture?.dispose());
  }
}
