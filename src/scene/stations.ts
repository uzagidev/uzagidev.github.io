import * as THREE from "three";
import { V, turn } from "./math";
import { Ship } from "./ship";

export const EYE = 3.2;
export const NEAR_WIDE = 12.2;
export const NEAR_PORTRAIT = 8.4;
export const HERO_WIDE = V(2.15, 0.4, -7.7);
export const HERO_PORTRAIT = V(0.35, 0.1, -6.3);
export const LANDING_WIDE = new THREE.Vector2(2.9, -2.4);
export const LANDING_PORTRAIT = new THREE.Vector2(1.15, -3);
export const shipScale = (portrait: boolean) => (portrait ? 0.72 : 1);

export interface Station {
  center: THREE.Vector3;
  radius: number;
  camera: THREE.Vector3;
  look: THREE.Vector3;
  ship: THREE.Vector3;
  shipTurn: THREE.Quaternion;
  shift: number;
}

const MARS = V(24, -6, -335);
export const MARS_VIEW = V(-0.2, 0.3, 1);

export function buildStations(portrait: boolean): Station[] {
  const planet = (center: THREE.Vector3, radius: number, distance: number, from: THREE.Vector3) => ({
    center,
    radius,
    camera: center.clone().addScaledVector(from.normalize(), distance),
    look: center.clone(),
  });
  const last = V(6, -10, -455);
  const r = 8;
  const eye = r + EYE;
  const near = portrait ? NEAR_PORTRAIT : NEAR_WIDE;
  const x = portrait ? LANDING_PORTRAIT.x : LANDING_WIDE.x;
  const z = portrait ? LANDING_PORTRAIT.y : LANDING_WIDE.y;
  const ground = Math.sqrt(r * r - x * x - z * z);
  const up = V(x, ground, z).normalize();
  return [
    {
      center: V(0, 0, 0),
      radius: 3,
      camera: V(0, 0, 10),
      look: V(0, 0, 0),
      shift: 0,
      ship: portrait ? V(-3.4, 5.4, -24) : V(-1.6, 0.9, -25),
      shipTurn: turn(0.25, 0.75, -0.1),
    },
    {
      ...planet(V(24, -4, -100), 9, 35, V(-0.25, 0.12, 1)),
      shift: -0.23,
      ship: portrait ? V(2.4, -2.6, -19) : V(4.0, -3.0, -19),
      shipTurn: turn(0.3, -0.75, 0.12),
    },
    {
      ...planet(V(-26, 8, -215), 12, 47, V(0.2, 0.1, 1)),
      shift: 0.22,
      ship: portrait ? V(-2.8, -3.2, -19) : V(-4.4, -3.4, -20),
      shipTurn: turn(0.3, 0.85, -0.14),
    },
    {
      ...planet(MARS, 9, 28, MARS_VIEW.clone()),
      look: MARS.clone().add(V(0, portrait ? 6.2 : 6.6, 0)),
      shift: -0.25,
      ship: portrait ? V(2.1, -1.9, -16.5) : V(-3.7, -3.5, -16.5),
      shipTurn: turn(0.3, 0.8, -0.12),
    },
    {
      center: last,
      radius: r,
      shift: 0,
      camera: last.clone().add(V(0, eye, near)),
      look: last.clone().add(V(0, eye, 0)),
      ship: up
        .clone()
        .multiplyScalar(r + Ship.GEAR * shipScale(portrait) - 0.04)
        .add(V(0, -eye, -near)),
      shipTurn: new THREE.Quaternion()
        .setFromUnitVectors(
          V(0, 1, 0),
          up
            .clone()
            .lerp(V(0, 1, 0), 0.55)
            .normalize(),
        )
        .multiply(turn(0, -1.05, 0)),
    },
  ];
}

export function buildCurves(stations: Station[]) {
  return stations.slice(0, -1).map((s, i) => {
    const next = stations[i + 1];
    const side = Math.sign(next.center.x - s.center.x);
    const pass = s.center.clone().add(V(side * s.radius * 2.1, s.radius * 0.5, s.radius * 0.3));
    const approach = next.camera
      .clone()
      .lerp(pass, 0.4)
      .add(V(0, 4, 0));
    return new THREE.CatmullRomCurve3([s.camera, pass, approach, next.camera], false, "centripetal");
  });
}

export const liftAt = (n: number, portrait: boolean) => (!portrait || n === 4 ? 0 : n === 0 ? 0.03 : 0.185);
