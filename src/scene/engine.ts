import * as THREE from "three";
import { landmarks } from "../content";
import { introDone } from "../intro";
import { toolFocus } from "../toolFocus";
import { Astronaut } from "./character/astronaut";
import { makeDish } from "./dish";
import { buildEnvironment } from "./environment";
import { launchFleet } from "./fleet";
import { scatterFloaters } from "./floaters";
import { GpuFence } from "./gpuFence";
import { makeGroundShadow } from "./ground";
import { Helm } from "./helm";
import { Hologram } from "./hologram";
import { MailShip } from "./mailship";
import { V, turn } from "./math";
import { Meteors } from "./meteors";
import { NameTag } from "./nametag";
import { plantOrchard } from "./orchard";
import { breathe, nextFrame } from "./pace";
import { RIM_LIGHT } from "./palette";
import { makePlanet, makeRing, SUN } from "./planet";
import { pickQuality } from "./quality";
import { Sharpness } from "./sharpness";
import { Ship } from "./ship";
import { makeDust, makeStars } from "./stars";
import {
  EYE,
  NEAR_WIDE,
  NEAR_PORTRAIT,
  HERO_WIDE,
  HERO_PORTRAIT,
  LANDING_WIDE,
  LANDING_PORTRAIT,
  shipScale,
  buildStations,
  buildCurves,
  liftAt,
} from "./stations";
import { buildYard } from "./yard";

const { lerp, clamp, smoothstep, smootherstep, damp } = THREE.MathUtils;

const CURTAIN = 2600;
const ENTRANCE = 2.6;
const CLICK_GAP = 450;
const ADMIRE = 0.8;

interface SceneEvents {
  onReady: () => void;
  onTravel: (t: number, homeward: boolean) => void;
}

export async function startScene(canvas: HTMLCanvasElement, { onReady, onTravel }: SceneEvents) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const small = matchMedia("(max-width: 800px), (pointer: coarse)").matches;
  const quality = pickQuality(small);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: quality.antialias,
    powerPreference: "high-performance",
  });
  const meter = new URLSearchParams(location.search).has("fps") ? (await import("./meter")).makeMeter(quality.gpu) : null;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  let dpr = Math.min(devicePixelRatio, 2, Math.sqrt(quality.pixels / (innerWidth * innerHeight)));
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  await breathe();
  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);
  await breathe();
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);

  const sun = new THREE.DirectionalLight("#fff1e0", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality.shadow);
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 24 });
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2;
  const rim = new THREE.DirectionalLight(RIM_LIGHT, 1.7);
  scene.add(sun, sun.target, rim, rim.target);

  const stars = makeStars(quality.stars, dpr);
  const dust = makeDust(small ? 500 : 1100);
  const meteors = new Meteors();
  const hologram = new Hologram();
  scene.add(stars, dust, meteors.mesh, hologram.group);

  await breathe();
  let stations = buildStations(false);

  const lite = small || quality.pixels < 2_000_000;
  const size = lite ? 512 : 768;
  const planets = [
    makePlanet("earth", size),
    makePlanet("moon", lite ? 640 : 1024, [lite ? "moon-small" : "moon", "moon-height"]),
    makePlanet("mars", size),
    makePlanet("enceladus", lite ? 512 : 1024),
    makePlanet("saturn", lite ? 256 : 384),
  ];
  planets.forEach((p, i) => {
    if (i < 4) p.group.position.copy(stations[i + 1].center);
    scene.add(p.group);
  });

  const saturn = planets[4];
  const ring = makeRing(7.27, 13.3, 5.86);
  ring.rotation.x = -Math.PI / 2;
  ring.material.uniforms.uC.value = saturn.group.position;
  saturn.group.add(ring);
  saturn.ball.scale.y = saturn.halo.scale.y = 0.9;
  const tilt = THREE.MathUtils.degToRad(26.7);
  const pole = V(0.947 * Math.sin(tilt), Math.cos(tilt), 0.321 * Math.sin(tilt)).normalize();
  saturn.group.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, pole);
  const VIETNAM = -THREE.MathUtils.degToRad(105 + 90);
  planets[0].group.rotation.set(0.22, 0, -0.12);

  await breathe();
  const orchard = await plantOrchard(planets[1]);

  await breathe();
  const yard = await buildYard(planets[2]);

  planets[3].group.add(makeDish());
  const footShadow = makeGroundShadow(planets[3].group, 0.7);
  const shipShadow = makeGroundShadow(planets[3].group, 2);

  const floaters = await scatterFloaters(scene);
  const fleet = await launchFleet(scene);

  await breathe();
  const astronaut = await Astronaut.make();
  await breathe();
  const ship = new Ship();
  await breathe();
  scene.add(astronaut.group, ship.group);
  const mailShip = new MailShip(scene, camera, canvas);
  const nameTag = new NameTag(canvas);

  let width = 1;
  let height = 1;
  let portrait = false;
  let holds: [number, number][] = [];
  let marks: number[] = [];
  let toolMarks: number[] = [];
  let formBottom = 0;
  let curves: THREE.CatmullRomCurve3[] = [];

  function measure() {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight)
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    portrait = width / height < 0.95;
    camera.aspect = width / height;
    dust.material.uniforms.uView.value.set(width, height);
    stations = buildStations(portrait);
    saturn.group.position.copy(stations[4].center).add(portrait ? V(18, 4, -115) : V(-29, 9.5, -60));
    curves = buildCurves(stations);
    fleet.place(stations, curves, portrait, camera.aspect);
    const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
    holds = [...document.querySelectorAll<HTMLElement>("[data-station]")].map((el, i, all) => {
      const y = top(el);
      const end = y + el.offsetHeight;
      return [i === 0 ? 0 : y - height * 0.3, i === all.length - 1 ? Infinity : end - height * (i === 0 ? 0.92 : 0.7)];
    });
    const place = (mesh: THREE.Object3D, x: number, z: number) => {
      const up = V(x, Math.sqrt(64 - x * x - z * z), z).normalize();
      mesh.position.copy(up).multiplyScalar(8.03);
      mesh.quaternion.setFromUnitVectors(V(0, 0, 1), up);
    };
    place(footShadow, portrait ? -0.75 : -0.5, 0);
    place(shipShadow, ...(portrait ? LANDING_PORTRAIT : LANDING_WIDE).toArray());
    shipShadow.scale.setScalar(shipScale(portrait));
    const form = document.querySelector(".contact-form");
    const landing = form?.closest("section");
    formBottom = form && landing ? form.getBoundingClientRect().bottom - landing.getBoundingClientRect().top : 0;
    const middles = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)].map((el) => top(el) + el.offsetHeight / 2);
    marks = middles("[data-project]");
    toolMarks = middles("[data-tools]");
  }

  function journey(y: number) {
    for (let i = 0; i < holds.length; i++) {
      if (y < holds[i][0]) return i - 1 + (y - holds[i - 1][1]) / (holds[i][0] - holds[i - 1][1]);
      if (y <= holds[i][1]) return i;
    }
    return holds.length - 1;
  }

  function activeOf(marks: number[], y: number) {
    const at = y + height * (portrait ? 0.68 : 0.5);
    for (let i = 0; i < marks.length - 1; i++)
      if (at < marks[i + 1]) return i + smoothstep(at, lerp(marks[i], marks[i + 1], 0.3), lerp(marks[i], marks[i + 1], 0.7));
    return marks.length - 1;
  }

  const pointer = new THREE.Vector2(9, 9);
  const parallax = new THREE.Vector2();
  const gaze = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "mouse") pointer.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
  };

  const SOLID = "a, button, input, textarea, label, .console";
  let covered = false;
  let overProject = false;
  let clicks = 0;
  let lastClick = 0;
  let greeted = -10;
  let outside = false;
  let atMars = false;
  const probe = new THREE.Vector3();
  const UP = V(0, 1, 0);
  const click = new THREE.Vector2();
  const spot = new THREE.Vector3();

  function touches(p: THREE.Vector2, center: THREE.Vector3, halfWidth: number, halfHeight: number) {
    const reach = 1 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * center.distanceTo(camera.position));
    spot.copy(center).project(camera);
    return (
      spot.z < 1 && Math.abs(spot.x - p.x) * camera.aspect < halfWidth * reach && Math.abs(spot.y - p.y) < halfHeight * reach
    );
  }
  const floaterAt = (p: THREE.Vector2) =>
    floaters.items.find((f) => f.pivot.visible && touches(p, f.pivot.position, 1.15 * f.scale, 0.95 * f.scale));
  const linkAt = (p: THREE.Vector2) =>
    hologram.contains(p, camera)
      ? document.querySelectorAll("[data-project]")[hologram.active].querySelector<HTMLAnchorElement>("a[href]")
      : null;
  const toolAt = (p: THREE.Vector2): [number, number] | null => {
    for (const [g, crate] of yard.crates.entries())
      if (atMars && crate.open > 0.9)
        for (const [i, tool] of crate.tools.entries())
          if (touches(p, tool.pivot.getWorldPosition(probe), 0.68, 0.68)) return [g, i];
    return null;
  };
  const roverAt = (p: THREE.Vector2) =>
    atMars && touches(p, yard.rover.group.getWorldPosition(probe).addScaledVector(UP, 1.2), 1.7, 1.4);
  const craftAt = (p: THREE.Vector2) =>
    fleet.crafts.find(({ pivot, scale }) => {
      if (!pivot.visible) return false;
      const away = pivot.position.distanceTo(camera.position);
      const least = (22 / height) * 2 * away * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const reach = Math.max(1.35 * scale, least);
      return away < 45 && touches(p, pivot.position, reach, reach);
    });
  const astronautAt = (p: THREE.Vector2) => outside && touches(p, astronaut.group.position, 0.8, 1.6);

  const onOver = (e: PointerEvent) => {
    const over = e.target instanceof Element ? e.target : null;
    covered = !!over?.closest(SOLID);
    overProject = e.pointerType === "mouse" && !!over?.closest("[data-project] a");
  };
  let cutFrames = 0;
  const onLink = (e: Event) => {
    if (e.type === "popstate" || (e.target instanceof Element && e.target.closest('a[href^="#"]'))) cutFrames = 4;
  };
  const onClick = (e: MouseEvent) => {
    if (!e.isTrusted || e.detail === 0) return;
    clicks = e.timeStamp - lastClick < CLICK_GAP ? clicks + 1 : 1;
    lastClick = e.timeStamp;
    if (clicks === 5) {
      clicks = 0;
      if (!reduced.matches) meteors.start();
      getSelection()?.removeAllRanges();
    }
    if (e.target instanceof Element && e.target.closest(SOLID)) return;
    click.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
    const link = linkAt(click);
    if (link) return link.click();
    nameTag.hide();
    const craft = craftAt(click);
    if (craft && !astronautAt(click)) nameTag.show(craft.name, craft.pivot, 1.2 * craft.scale);
    if (reduced.matches) return;
    if (astronautAt(click)) {
      if (clock - greeted > 2.4) greeted = clock;
      return;
    }
    const picked = toolAt(click);
    if (picked) return void (yard.crates[picked[0]].tools[picked[1]].whirl = 1);
    if (roverAt(click)) return yard.rover.hop();
    const hit = floaterAt(click);
    if (!hit) return;
    floaters.push(hit, click, camera);
  };

  let entrance = 1;
  let entering = false;
  introDone.then(() => (entering = true));
  const order = planets.map((_, n) => n);
  const queue: THREE.Object3D[] = [];
  const gpu = new GpuFence(renderer);
  let reported = -1;
  let rush = 0;
  let landed = 0;
  let homeward = false;
  let t = -1;
  let landmark = 0;
  let hovered: [number, number] | null = null;
  let pointed: HTMLAnchorElement | null = null;
  let last = performance.now();
  let clock = 0;
  let raf = 0;
  let stopped = false;
  const sharpness = new Sharpness(dpr);
  let preparing = true;
  const target = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const local = new THREE.Vector3();
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const screen = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const euler = new THREE.Euler();
  const helm = new Helm();
  const boardingTurn = turn(0.3, -0.7, 0.05);
  const cruising = turn(0.3, 0, 0).multiply(turn(0, Math.PI, 0));

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const elapsed = now - last;
    const dt = Math.min(elapsed / 1000, 0.05);
    last = now;
    const motion = reduced.matches ? 0 : 1;
    clock += dt * motion;

    const away = (n: number) => Math.abs(Math.min(n + 1, 4) - t);
    const pending = order.filter((n) => planets[n].ready && !planets[n].baked).sort((p, q) => away(p) - away(q))[0];
    if (!gpu.busy()) {
      if (pending !== undefined && (away(pending) < 1.2 || !queue.length)) {
        planets[pending].bake(renderer);
        gpu.mark();
      } else if (queue.length) {
        preload(queue.shift()!);
        gpu.mark();
      } else if (!hologram.warm(renderer) && planets.every((p) => p.baked || p.failed)) {
        preparing = false;
      }
    }
    if (!preparing) {
      const lowered = sharpness.adapt(elapsed);
      if (lowered) {
        dpr = lowered;
        renderer.setPixelRatio(dpr);
        stars.material.uniforms.uDpr.value = dpr;
      }
    }
    meter?.(elapsed, `chặng ${t.toFixed(2)}, độ nét ${dpr.toFixed(2)}${preparing ? ", đang chuẩn bị nền" : ""}`);

    const goal = journey(Math.max(scrollY, 0));
    const first = t < 0;
    const cut = first || !motion || cutFrames > 0;
    if (cutFrames) cutFrames--;
    if (Math.abs(goal - t) > 0.004) homeward = goal < t;
    t = !motion ? Math.round(goal) : cut ? goal : damp(t, goal, 5.5, dt);
    if (Math.abs(t - goal) < 0.0004) t = goal;
    if (t === 0) homeward = false;
    if (t !== reported) onTravel((reported = t), homeward);
    if (first) entrance = motion && t < 0.02 ? 0 : 1;
    if (entering) entrance = t > 0.05 || !motion ? 1 : Math.min(1, entrance + dt / ENTRANCE);
    const i = Math.min(Math.floor(t), stations.length - 2);
    const k = t - i;
    const a = stations[i];
    const b = stations[i + 1];
    const boarding = i === 0;
    const landing = i === stations.length - 2;
    const leg = boarding ? clamp((k - 0.34) / 0.66, 0, 1) : landing ? clamp(k / 0.74, 0, 1) : k;
    const ease = smootherstep(leg, 0, 1);
    const fly = smoothstep(leg, 0.03, 0.24) * (1 - smoothstep(leg, 0.74, 0.97));

    curves[i].getPoint(ease, camera.position);
    target.lerpVectors(a.look, b.look, smoothstep(leg, 0.04, 0.6));
    if (motion && Math.abs(pointer.x) <= 1) {
      parallax.x = damp(parallax.x, pointer.x, 2.5, dt);
      parallax.y = damp(parallax.y, pointer.y, 2.5, dt);
    }
    camera.position.x += parallax.x * 0.35;
    camera.position.y += parallax.y * 0.25;
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.rotateZ(-Math.sign(b.center.x - a.center.x) * fly * 0.12);
    const half = Math.tan(THREE.MathUtils.degToRad(20 + fly * 7 + rush * 6));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(portrait ? half / Math.min(1, camera.aspect * 1.25) : half));
    const across = portrait ? 0 : lerp(a.shift, b.shift, ease) * (1 - fly);
    const drop = clamp((formBottom + 12) / height - 0.5, 0, 0.2);
    const lift = (n: number) => (n === stations.length - 1 ? -drop : liftAt(n, portrait));
    const upward = lerp(lift(i), lift(i + 1), ease);
    camera.setViewOffset(width, height, -across * width, upward * height, width, height);
    camera.updateMatrixWorld();

    velocity.subVectors(camera.position, previous);
    if (cut || velocity.length() > 60) velocity.set(0, 0, 0);
    previous.copy(camera.position);
    rush = damp(rush, fly * smoothstep(velocity.length() / Math.max(dt, 0.008), 35, 190), 5, dt);

    const pickup = boarding ? smoothstep(k, 0, 0.2) : 1;
    const leave = 1 - smoothstep(leg, 0, 0.3);
    const arrive = smoothstep(leg, 0.66, 1);
    const cruise = 1 - leave - arrive;
    const size = shipScale(portrait);
    local.copy(a.ship);
    qa.copy(a.shipTurn);
    if (boarding) {
      local.lerp(screen.set(portrait ? 0.3 : 1.2, -1.1, -11), pickup);
      qa.slerp(qb.copy(boardingTurn), pickup);
    }
    local
      .multiplyScalar(leave)
      .addScaledVector(b.ship, arrive)
      .add(screen.set(Math.sin(leg * 9) * 0.9, (portrait ? -2.2 : -1.9) + Math.sin(leg * 7) * 0.5, -11.5).multiplyScalar(cruise));
    const touchdown = landing ? smoothstep(k, 0.56, 0.8) : 0;
    if (landing) local.y += arrive * (1 - touchdown) * 2.6;
    const hover = motion * (landing ? 1 - touchdown : 1) * (1 - fly * 0.5);
    local.y += Math.sin(clock * 0.8 + 2) * 0.12 * hover;
    const arriving = 1 - (1 - entrance) ** 3;
    if (entrance < 1) local.lerp(screen.set(portrait ? 1.6 : 3.4, 1.9, 2.5), 1 - arriving);
    if (entrance < 1) qa.slerp(cruising, 1 - smoothstep(entrance, 0.35, 1));
    qa.slerp(b.shipTurn, smoothstep(leg, 0.5, 0.95));
    const about = Math.PI * fly * (screen.set(0, 0, 1).applyQuaternion(qa).x < 0 ? 1 : -1);
    qb.setFromEuler(euler.set(0, 0, Math.sin(leg * 9 + 1.2) * 0.32)).multiply(cruising);
    qa.slerp(qb, fly);
    const course = !homeward ? "out" : boarding && k < 0.11 ? "park" : "home";
    helm.steer(qa, course, { out: 0, home: about, park: -Math.PI }, dt, cut);
    ship.group.position.copy(local.add(helm.drift)).applyMatrix4(camera.matrixWorld);
    qa.multiply(qb.setFromEuler(euler.set(Math.sin(clock * 0.6) * 0.03 * hover, 0, Math.sin(clock * 0.5) * 0.05 * hover)));
    ship.group.quaternion.copy(camera.quaternion).multiply(qa);
    ship.group.scale.setScalar(size);
    ship.group.updateMatrixWorld();
    const hop = boarding ? 1 - smoothstep(k, 0.1, 0.27) : landing ? smoothstep(k, 0.83, 0.97) : 0;
    const open = boarding ? smoothstep(k, 0.05, 0.13) * (1 - smoothstep(k, 0.26, 0.33)) : landing ? smoothstep(k, 0.77, 0.84) : 0;
    const descend = landing ? smoothstep(k, 0.55, 0.62) * (1 - smoothstep(k, 0.76, 0.8)) * 0.45 : 0;
    ship.update(
      Math.abs(helm.rate) * 0.1 +
        Math.max(
          fly * (1 + rush * 1.1 + helm.facing),
          descend,
          1.5 * (1 - smoothstep(entrance, 0.5, 1)),
          boarding ? pickup * leave * 0.25 : 0,
        ),
      open,
      landing ? smoothstep(k, 0.5, 0.64) : 0,
      clock,
    );

    if (boarding) local.copy(portrait ? HERO_PORTRAIT : HERO_WIDE);
    else local.set(portrait ? -0.75 : -0.5, Astronaut.FOOT - EYE - 0.02, portrait ? -NEAR_PORTRAIT : -NEAR_WIDE);
    const adrift = boarding ? motion : 0;
    local.y += Math.sin(clock * 0.8) * 0.1 * adrift;
    local.x += Math.sin(clock * 0.53 + 1) * 0.07 * adrift;
    local.applyMatrix4(camera.matrixWorld);
    seat.copy(Ship.SEAT).applyMatrix4(ship.group.matrixWorld);
    astronaut.group.position.lerpVectors(seat, local, hop);
    astronaut.group.position.y += Math.sin(hop * Math.PI) * 1.5 * size;
    outside = boarding ? hop > 0.98 : hop > 0.99;
    const since = outside ? clock - greeted : 10;
    const greet = smoothstep(since, 0, 0.35) * (1 - smoothstep(since, 1.9, 2.4));
    const jump = boarding ? 0 : Math.sin(clamp(since / 0.9, 0, 1) * Math.PI);
    astronaut.group.position.y += jump * 0.4;
    screen.copy(astronaut.group.position).project(camera);
    const aim = mailShip.leaving ? probe.copy(mailShip.object.position).project(camera) : pointer;
    gaze.set(0, 0);
    if (motion && outside && Math.abs(aim.x) <= 1)
      gaze.set(clamp((aim.x - screen.x) * camera.aspect * 0.75, -0.75, 0.75), clamp((aim.y - screen.y - 0.2) * 0.6, -0.4, 0.4));
    if (boarding)
      qb.setFromEuler(
        euler.set(
          0.12 + Math.sin(clock * 0.45) * 0.07 * adrift,
          -0.38 + Math.sin(clock * 0.37) * 0.16 * adrift,
          -0.2 + Math.sin(clock * 0.5) * 0.07 * adrift,
        ),
      );
    if (!boarding) qb.setFromEuler(euler.set(0, 0.1 + smoothstep(clock - greeted, 0.05, 0.85) * Math.PI * 2, 0));
    qa.copy(camera.quaternion).multiply(qb);
    astronaut.group.quaternion.copy(ship.group.quaternion).slerp(qa, smoothstep(hop, 0.15, 0.95));
    astronaut.group.scale.setScalar(lerp(Ship.SEAT_SCALE * size, 1, hop));
    const leap = Math.sin(hop * Math.PI) * 0.7;
    const sit = (1 - leap) * (1 - hop);
    astronaut.update(
      {
        fly: leap,
        sit,
        float: boarding ? (1 - leap - sit) * (1 - greet) : 0,
        wave: (1 - leap - sit) * (boarding ? greet : 1),
      },
      { clock, dt, motion, look: gaze, cheer: greet > 0 || mailShip.leaving || (motion > 0 && astronautAt(pointer)) },
    );
    footShadow.material.uniforms.uA.value = landing ? smoothstep(k, 0.92, 0.98) * (1 - jump * 0.7) : 0;
    shipShadow.material.uniforms.uA.value = touchdown;

    sun.target.position.lerpVectors(ship.group.position, astronaut.group.position, boarding ? hop : hop * 0.5);
    sun.position.copy(sun.target.position).addScaledVector(SUN, 11);
    sun.shadow.intensity = landing ? 1 - hop * 0.7 : 1;
    rim.target.position.copy(sun.target.position);
    rim.position.copy(sun.target.position).add(screen.set(6, 1.5, -6));

    floaters.update({ shown: t < 0.9, camera, pointer, portrait, motion, entrance, leg: k, dt, clock });

    fleet.update(t, clock);

    planets.forEach((p, n) => {
      p.group.visible = p.baked && Math.abs(Math.min(n + 1, 4) - t) < 1.6;
      p.uniforms.uTime.value = clock;
    });
    planets[0].ball.rotation.y = VIETNAM + clock * 0.012;
    saturn.ball.rotation.y = clock * 0.05;
    const wanted = activeOf(marks, scrollY);
    landmark = cut ? wanted : damp(landmark, wanted, 5, dt);
    orchard.spin.rotation.y = -(landmark / landmarks.length) * Math.PI * 2;

    if (planets[1].group.visible) orchard.update(clock);
    atMars = Math.abs(t - 3) < 0.05;
    if (planets[2].group.visible)
      yard.update({
        wanted: activeOf(toolMarks, scrollY),
        near: 1 - smoothstep(Math.abs(t - 3), 0.04, 0.2),
        focus: hovered ?? [toolFocus.group, toolFocus.item],
        dt,
        clock,
        still: !motion,
        cut,
        pixels: height * dpr,
      });

    orchard.spin.updateMatrixWorld();
    orchard.beacons[Math.max(Math.round(landmark), 0) % orchard.beacons.length].getWorldPosition(target);
    local.set(portrait ? 1.1 : 1.5, (portrait ? -0.5 : -0.7) + Math.sin(clock * 0.7) * 0.12, 15.5);
    screen.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(local.x);
    seat.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(local.y);
    screen.add(seat).add(stations[2].center);
    seat.setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(local.z);
    screen.add(seat);
    qa.copy(camera.quaternion).multiply(
      qb.setFromEuler(euler.set(-0.08 - parallax.y * 0.12, (portrait ? -0.14 : -0.24) + parallax.x * 0.2, 0)),
    );
    hologram.update({
      project: landmark,
      near: 1 - smoothstep(Math.abs(t - 2), 0.01, 0.1),
      lit: overProject || !!pointed,
      source: target,
      at: screen,
      facing: qa,
      size: portrait ? 1.15 : 1.28,
      clock,
      dt: cut ? 0 : dt,
    });
    if (Math.abs(pointer.x) <= 1) {
      const link = covered ? null : linkAt(pointer);
      if (link !== pointed) {
        pointed?.classList.remove("is-lit");
        link?.classList.add("is-lit");
        pointed = link;
      }
      const over = covered ? null : toolAt(pointer);
      if (over?.join() !== hovered?.join()) {
        hovered = over;
        document
          .querySelectorAll("[data-tools]")
          .forEach((el, g) =>
            el.querySelectorAll("li").forEach((li, i) => li.classList.toggle("is-lit", over?.[0] === g && over[1] === i)),
          );
      }
      const hot =
        !!link ||
        !!over ||
        (!covered &&
          (!!craftAt(pointer) ||
            (motion > 0 && (astronautAt(pointer) || roverAt(pointer) || (t < 0.3 && !!floaterAt(pointer))))));
      document.body.style.cursor = hot ? "pointer" : "";
    }
    landed = outside && !boarding && entering && !preparing && motion ? landed + dt : 0;
    if (landed > ADMIRE && !meteors.seen) meteors.start();
    meteors.update(dt, camera.aspect);

    stars.position.copy(camera.position);
    stars.material.uniforms.uTime.value = clock;
    dust.material.uniforms.uCam.value.copy(camera.position);
    dust.material.uniforms.uStretch.value
      .copy(velocity)
      .multiplyScalar(0.05 / Math.max(dt, 0.008))
      .clampLength(0.06, 9 + rush * 17);
    dust.material.uniforms.uPower.value = 0.32 + fly * 0.45 + rush * 0.55;

    mailShip.update(dt, clock, motion);
    nameTag.update(camera, width, height);
    renderer.render(scene, camera);
  }

  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  observer.observe(document.body);
  document.querySelectorAll("[data-station], [data-project], [data-tools]").forEach((el) => observer.observe(el));
  addEventListener("pointermove", onPointer, { passive: true });
  addEventListener("pointerover", onOver, { passive: true });
  addEventListener("click", onClick);
  addEventListener("click", onLink);
  addEventListener("popstate", onLink);
  function dispose() {
    stopped = true;
    mailShip.dispose();
    nameTag.dispose();
    planets.forEach((p) => p.dispose());
    cancelAnimationFrame(raf);
    observer.disconnect();
    removeEventListener("pointermove", onPointer);
    removeEventListener("pointerover", onOver);
    removeEventListener("click", onClick);
    removeEventListener("click", onLink);
    removeEventListener("popstate", onLink);
    document.body.style.cursor = "";
    hologram.dispose();
    scene.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) {
          if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
          m.dispose();
        }
      }
    });
    scene.environment?.dispose();
    renderer.dispose();
  }

  const nearest = Math.round(journey(scrollY));
  const urgent = nearest < 2 ? [0] : [nearest - 1, nearest - 2, ...(nearest === 4 ? [4] : [])];
  function preload(part: THREE.Object3D) {
    const restore: (() => void)[] = [];
    const set = <K extends "visible" | "frustumCulled">(o: THREE.Object3D, key: K, value: boolean) => {
      const old = o[key];
      o[key] = value;
      restore.push(() => (o[key] = old));
    };
    for (const other of scene.children) if (other !== part && !(other instanceof THREE.Light)) set(other, "visible", false);
    part.traverse((o) => {
      set(o, "visible", true);
      set(o, "frustumCulled", false);
    });
    const viewport = renderer.getViewport(new THREE.Vector4());
    renderer.setViewport(0, 0, 4, 4);
    renderer.render(scene, camera);
    renderer.setViewport(viewport);
    restore.reverse().forEach((undo) => undo());
  }
  async function begin() {
    const settled = async () => {
      do await nextFrame();
      while (!stopped && gpu.busy());
    };
    const prepared = Promise.all(urgent.map((n) => planets[n].prepare(renderer)));
    const later = new Set<THREE.Object3D>([hologram.group, meteors.mesh, mailShip.object]);
    planets.forEach((p, n) => !urgent.includes(n) && later.add(p.group));
    if (nearest > 0) floaters.items.forEach((f) => later.add(f.pivot));
    fleet.crafts.forEach((craft) => Math.abs(craft.when - nearest) > 0.7 && later.add(craft.pivot));
    const parts = scene.children.filter((o) => !(o instanceof THREE.Light) && o !== sun.target && o !== rim.target);
    for (const part of parts) {
      if (later.has(part)) continue;
      await renderer.compileAsync(part, camera, scene);
      if (stopped) return;
      preload(part);
      gpu.mark();
      await settled();
    }
    const paint = async (n: number, until = Infinity) => {
      while (!stopped && planets[n].ready && !planets[n].baked && performance.now() < until) {
        planets[n].bake(renderer);
        gpu.mark();
        await settled();
      }
    };
    await prepared;
    for (const n of urgent) await paint(n);
    for (const part of later) {
      if (stopped || performance.now() > CURTAIN) break;
      await renderer.compileAsync(part, camera, scene);
      preload(part);
      gpu.mark();
      await settled();
      later.delete(part);
    }
    for (const n of order) {
      if (stopped || performance.now() > CURTAIN) break;
      await Promise.race([planets[n].prepare(renderer), new Promise((r) => setTimeout(r, CURTAIN - performance.now()))]);
      await paint(n, CURTAIN);
    }
    if (stopped) return;
    last = performance.now();
    raf = requestAnimationFrame((now) => {
      frame(now);
      onReady();
    });
    await introDone;
    for (const part of later) {
      if (stopped) return;
      await renderer.compileAsync(part, camera, scene);
      queue.push(part);
    }
    for (const n of order) if (!stopped) await planets[n].prepare(renderer);
  }
  begin().catch((error) => {
    console.warn("Không dựng được cảnh 3D:", error);
    onReady();
  });

  return dispose;
}
