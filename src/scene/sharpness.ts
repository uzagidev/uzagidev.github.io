import { MathUtils } from "three";

const MIN_DPR = 0.6;
const SAMPLES = 24;

export class Sharpness {
  private readonly samples: number[] = [];
  private before = 0;
  private useless = 0;

  constructor(private dpr: number) {}

  adapt(elapsed: number): number | null {
    if (elapsed > 400 || this.useless > 1 || this.dpr <= MIN_DPR) return null;
    if (this.samples.push(elapsed) < SAMPLES) return null;
    const typical = this.samples.sort((p, q) => p - q)[SAMPLES / 2];
    this.samples.length = 0;
    if (typical < 21) {
      this.before = 0;
      return null;
    }
    if (this.before && typical > this.before * 0.93) this.useless++;
    this.before = typical;
    this.dpr = Math.max(MIN_DPR, this.dpr * MathUtils.clamp(Math.sqrt(16 / typical), 0.65, 0.88));
    return this.dpr;
  }
}
