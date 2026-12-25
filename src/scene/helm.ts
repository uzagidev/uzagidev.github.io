import * as THREE from "three";

const PACE = 5;
const BANK = 0.12;
const SPEED = 9;
const FULL = Math.PI * 2;
const AHEAD = new THREE.Vector3(0, 0, 1);

type Course = "out" | "home" | "park";

export class Helm {
  readonly drift = new THREE.Vector3();
  rate = 0;
  facing = 0;
  private course: Course = "out";
  private lag = 0;
  private roll = 0;
  private readonly wanted = new THREE.Vector3();
  private readonly nose = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();

  steer(pose: THREE.Quaternion, course: Course, yaws: Record<Course, number>, dt: number, cut: boolean) {
    const lag = this.lag + yaws[this.course] - yaws[course];
    this.course = course;
    this.lag = cut ? 0 : lag - FULL * Math.round(lag / FULL);
    if (cut) this.rate = this.roll = 0;
    this.rate -= (this.lag * PACE + 2 * this.rate) * PACE * dt;
    this.lag += this.rate * dt;
    this.roll = THREE.MathUtils.damp(this.roll, -this.rate * BANK, 8, dt);

    pose.multiply(this.turn.setFromEuler(this.euler.set(0, yaws[course], 0)));
    this.wanted.copy(AHEAD).applyQuaternion(pose);
    pose.multiply(this.turn.setFromEuler(this.euler.set(0, this.lag, this.roll)));
    this.nose.copy(AHEAD).applyQuaternion(pose);
    this.facing = Math.max(this.nose.z, 0);
    this.drift.addScaledVector(this.nose.sub(this.wanted), SPEED * dt).multiplyScalar(cut ? 0 : Math.exp(-dt * 3.5));
  }
}
