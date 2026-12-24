import * as THREE from "three";
import { projects } from "../content";
import { Astronaut, type PoseName } from "./astronaut";
import { makePlanet, makeRing, SUN } from "./planet";
import { makeProp, mug } from "./props";
import { makeDust, makeStars } from "./stars";

const { lerp, clamp, smoothstep, smootherstep, damp } = THREE.MathUtils;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Một điểm dừng của hành trình; thứ tự khớp với các <section data-station>. */
interface Station {
  center: THREE.Vector3;
  radius: number;
  camera: THREE.Vector3;
  look: THREE.Vector3;
  /** Vị trí phi hành gia trong hệ toạ độ camera. */
  astronaut: THREE.Vector3;
  turn: THREE.Euler;
  pose: PoseName;
  /** Dời chủ thể trên màn hình ngang: tỉ lệ bề rộng, âm là sang trái. */
  shift: number;
}

const planetStation = (
  center: THREE.Vector3,
  radius: number,
  distance: number,
  from: THREE.Vector3,
  rest: Pick<Station, "astronaut" | "turn" | "shift">,
): Station => ({
  center,
  radius,
  camera: center.clone().addScaledVector(from.normalize(), distance),
  look: center.clone(),
  pose: "float",
  ...rest,
});

function buildStations(portrait: boolean): Station[] {
  const last = V(6, -10, -455);
  const r = 8;
  const near = portrait ? 7.6 : 10;
  return [
    {
      center: V(0, 0, 0), radius: 3, camera: V(0, 0, 10), look: V(0, 0, 0), pose: "float", shift: 0,
      astronaut: portrait ? V(0.35, 0.3, -5) : V(1.9, 0.62, -6.6),
      turn: new THREE.Euler(0.12, -0.38, -0.2),
    },
    planetStation(V(24, -4, -100), 9, 35, V(-0.25, 0.12, 1), {
      astronaut: V(portrait ? 1.5 : 3.3, portrait ? -1.6 : -1.5, -12),
      turn: new THREE.Euler(0.1, -0.75, 0.22), shift: -0.23,
    }),
    planetStation(V(-26, 8, -215), 12, 47, V(0.2, 0.1, 1), {
      astronaut: V(portrait ? -2.2 : -4.3, portrait ? -2.6 : -2.2, -13),
      turn: new THREE.Euler(-0.15, 0.7, -0.2), shift: 0.22,
    }),
    planetStation(V(24, -6, -335), 9, 43, V(-0.2, 0.3, 1), {
      astronaut: V(portrait ? 1.9 : 3.0, 2.3, -14),
      turn: new THREE.Euler(0.25, -0.5, 0.3), shift: -0.23,
    }),
    {
      center: last, radius: r, pose: "wave", shift: 0,
      camera: last.clone().add(V(0, r + 2.4, near)),
      look: last.clone().add(V(0, r + 2.4, 0)),
      astronaut: V(0, Astronaut.FOOT - 2.4, -near),
      turn: new THREE.Euler(0, -0.12, 0),
    },
  ];
}

/** Môi trường phản chiếu cho kính mũ và chi tiết kim loại. */
function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0820");
  const panel = (color: string, power: number, x: number, y: number, z: number, w: number, h: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel("#ffffff", 9, -5, 5, 6, 3, 3);
  panel("#8b5cff", 3, 7, 0, 2, 3, 9);
  panel("#ff8a5c", 1.6, 0, -6, 3, 9, 3);
  panel("#5c7cff", 1.4, -7, -1, -3, 5, 8);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  return target.texture;
}

export function startScene(canvas: HTMLCanvasElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const small = matchMedia("(max-width: 800px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const dpr = Math.min(devicePixelRatio, small ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);

  const sun = new THREE.DirectionalLight("#fff1e0", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 20 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight("#7a4dff", 3.4);
  scene.add(sun, sun.target, rim, rim.target);

  const stars = makeStars(small ? 2600 : 5200, dpr);
  const dust = makeDust(small ? 500 : 1100);
  scene.add(stars, dust);

  let stations = buildStations(false);

  // ---- Hành tinh ----
  const detail = small ? 4 : 5;
  const planets = [
    makePlanet({ radius: 9, colors: ["#574d78", "#8379a6", "#b3a9cc", "#e6dfee"], atmosphere: "#a88cff", scale: 2.2, craters: 1, bump: 1.6 }, detail),
    makePlanet({ radius: 12, colors: ["#0c2c5e", "#17939a", "#e88a5d", "#fbe0b4"], atmosphere: "#4fd8e8", scale: 1.7, sea: 0.5, clouds: 0.85, bump: 1.5 }, detail),
    makePlanet({ radius: 9, colors: ["#a9502f", "#e08e4b", "#f3c888", "#fff0d2"], atmosphere: "#ffb469", scale: 1.3, bands: 0.86 }, detail),
    makePlanet({ radius: 8, colors: ["#6d2a63", "#b8497e", "#e98aa0", "#ffd9d2"], atmosphere: "#ff7fb0", scale: 2.4, craters: 0.6, bump: 1.1 }, detail),
  ];
  planets.forEach((p, i) => {
    p.group.position.copy(stations[i + 1].center);
    scene.add(p.group);
  });

  const ring = makeRing(11.5, 19, 9);
  ring.rotation.set(-Math.PI / 2 + 0.12, 0.34, 0);
  ring.material.uniforms.uC.value = planets[2].group.position;
  planets[2].group.add(ring);

  // Mỗi dự án là một cột mốc cắm trên hành tinh Dự án
  const TILT = 0.92;
  const spin = new THREE.Group();
  planets[1].group.rotation.x = -TILT;
  planets[1].group.add(spin);
  spin.add(planets[1].ball);
  projects.forEach((project, i) => {
    const angle = (i / projects.length) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    const mark = makeProp[project.landmark]();
    mark.position.z = 12;
    mark.rotation.x = Math.PI / 2 - 0.25;
    mark.scale.setScalar(project.landmark === "keyboard" ? 2 : 2.5);
    if (project.landmark === "keyboard") mark.position.z += 1.7;
    holder.add(mark);
    spin.add(holder);
  });

  // Chảo ăng-ten ở điểm hạ cánh
  const dish = new THREE.Group();
  {
    const metal = new THREE.MeshStandardMaterial({ color: "#d9d5e6", roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.3, 16), metal);
    mast.position.y = 0.6;
    const curve = Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * 0.75, (i / 11) ** 2 * 0.3));
    const bowl = new THREE.Group();
    bowl.add(new THREE.Mesh(new THREE.LatheGeometry(curve, 40), metal));
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), metal);
    horn.position.y = 0.3;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffb454" }));
    tip.position.y = 0.62;
    bowl.add(horn, tip);
    bowl.position.y = 1.25;
    bowl.rotation.set(0.5, 0, 0.6);
    dish.add(mast, bowl);
    const up = V(-0.29, 1, -0.06).normalize();
    dish.position.copy(up).multiplyScalar(7.95);
    dish.quaternion.setFromUnitVectors(V(0, 1, 0), up);
    planets[3].group.add(dish);
  }
  const footShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 40),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } },
      vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform float uA; varying vec2 v; void main(){ gl_FragColor=vec4(.08,.01,.1,smoothstep(1.,.1,length(v))*.65*uA); }",
    }),
  );
  footShadow.rotation.x = -Math.PI / 2;
  footShadow.position.set(0.12, 8.03, -0.05);
  planets[3].group.add(footShadow);

  // ---- Đồ vật trôi quanh phi hành gia ở phần mở đầu ----
  const floaters = [
    { make: makeProp.keyboard, wide: V(-3.1, 1.75, 1.6), tall: V(-1.5, 3.1, 0), scale: 0.82, turn: V(-0.25, 0.45, 0.22) },
    { make: makeProp.laptop, wide: V(5.6, 1.75, 0), tall: V(2.0, 3.2, -1), scale: 0.95, turn: V(0.35, -0.6, -0.25) },
    { make: makeProp.bike, wide: V(-5.9, -0.5, -2), tall: V(-2.1, -1.1, 0), scale: 1.05, turn: V(0.1, 0.5, 0.3) },
    { make: makeProp.page, wide: V(-0.55, 2.5, -3), tall: V(0.4, 5.2, -3), scale: 0.95, turn: V(0.15, 0.4, -0.3) },
    { make: mug, wide: V(4.5, -0.85, 1.6), tall: V(2.0, -0.9, 1), scale: 0.85, turn: V(0.2, 0.3, -0.45) },
  ].map((f, i) => {
    const object = f.make();
    const pivot = new THREE.Group();
    const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    object.position.sub(center);
    pivot.add(object);
    pivot.scale.setScalar(f.scale);
    scene.add(pivot);
    return { ...f, pivot, push: V(0, 0, 0), phase: i * 1.9 };
  });

  const astronaut = new Astronaut();
  scene.add(astronaut.group);

  // ---- Bố cục trang -> hành trình ----
  let width = 1;
  let height = 1;
  let portrait = false;
  let holds: [number, number][] = [];
  let marks: number[] = [];
  let curves: THREE.CatmullRomCurve3[] = [];

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    portrait = width / height < 0.95;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    stations = buildStations(portrait);
    curves = stations.slice(0, -1).map((s, i) => {
      const next = stations[i + 1];
      const side = Math.sign(next.center.x - s.center.x);
      const pass = s.center.clone().add(V(side * s.radius * 2.1, s.radius * 0.5, s.radius * 0.3));
      const approach = next.camera.clone().lerp(pass, 0.4).add(V(0, 4, 0));
      return new THREE.CatmullRomCurve3([s.camera, pass, approach, next.camera], false, "centripetal");
    });
    const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
    holds = [...document.querySelectorAll<HTMLElement>("[data-station]")].map((el, i, all) => {
      const y = top(el);
      const end = y + el.offsetHeight;
      return [i === 0 ? 0 : y - height * 0.3, i === all.length - 1 ? Infinity : end - height * (i === 0 ? 0.92 : 0.7)];
    });
    marks = [...document.querySelectorAll<HTMLElement>("[data-project]")].map((el) => top(el) + el.offsetHeight / 2);
  }

  /** 0..n-1; phần lẻ nghĩa là đang bay giữa hai điểm dừng. */
  function journey(y: number) {
    for (let i = 0; i < holds.length; i++) {
      if (y < holds[i][0]) return i - 1 + (y - holds[i - 1][1]) / (holds[i][0] - holds[i - 1][1]);
      if (y <= holds[i][1]) return i;
    }
    return holds.length - 1;
  }

  /** Dự án đang nằm giữa màn hình, có nội suy khi cuộn giữa hai dự án. */
  function activeProject(y: number) {
    const at = y + height * (portrait ? 0.68 : 0.5);
    for (let i = 0; i < marks.length - 1; i++)
      if (at < marks[i + 1]) return i + smoothstep(at, lerp(marks[i], marks[i + 1], 0.3), lerp(marks[i], marks[i + 1], 0.7));
    return marks.length - 1;
  }

  const pointer = new THREE.Vector2(9, 9);
  const parallax = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "mouse") pointer.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
  };

  let t = -1;
  let landmark = 0;
  let last = performance.now();
  let clock = 0;
  let raf = 0;
  const target = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const local = new THREE.Vector3();
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const screen = new THREE.Vector3();
  // Nằm sấp, đầu hướng về phía trước, lưng quay về camera
  const flying = new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(-1.12, 0, 0))
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)));
  const flyingRoll = new THREE.Quaternion();

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const motion = reduced.matches ? 0 : 1;
    clock += dt * motion;

    const goal = journey(scrollY);
    const first = t < 0;
    // Giảm chuyển động: nhảy thẳng tới điểm dừng gần nhất, không bay
    t = !motion ? Math.round(goal) : first ? goal : damp(t, goal, 5.5, dt);
    if (Math.abs(t - goal) < 0.0004) t = goal;
    const i = Math.min(Math.floor(t), stations.length - 2);
    const k = t - i;
    const a = stations[i];
    const b = stations[i + 1];
    const ease = smootherstep(k, 0, 1);
    const fly = smoothstep(k, 0.03, 0.24) * (1 - smoothstep(k, 0.74, 0.97));
    const toNext = smoothstep(k, 0.35, 0.65);

    // Camera
    curves[i].getPoint(ease, camera.position);
    target.lerpVectors(a.look, b.look, smoothstep(k, 0.04, 0.6));
    if (motion && Math.abs(pointer.x) <= 1) {
      parallax.x = damp(parallax.x, pointer.x, 2.5, dt);
      parallax.y = damp(parallax.y, pointer.y, 2.5, dt);
    }
    camera.position.x += parallax.x * 0.35;
    camera.position.y += parallax.y * 0.25;
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.rotateZ(-Math.sign(b.center.x - a.center.x) * fly * 0.12);
    const half = Math.tan(THREE.MathUtils.degToRad(20 + fly * 7));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(portrait ? half / Math.min(1, camera.aspect * 1.25) : half));
    const across = portrait ? 0 : lerp(a.shift, b.shift, ease);
    const lift = (s: Station, n: number) => (n === 0 ? 0.06 : s.pose === "wave" ? 0 : 0.21);
    const upward = portrait ? lerp(lift(a, i), lift(b, i + 1), ease) : 0;
    camera.setViewOffset(width, height, -across * width, upward * height, width, height);
    camera.updateMatrixWorld();

    velocity.subVectors(camera.position, previous);
    if (first || velocity.length() > 60) velocity.set(0, 0, 0);
    previous.copy(camera.position);

    // Phi hành gia: vọt lên trước, camera đuổi theo, rồi vào vị trí
    const leave = 1 - smoothstep(k, 0, 0.3);
    const arrive = smoothstep(k, 0.68, 1);
    const cruise = 1 - leave - arrive;
    local.set(0, 0, 0)
      .addScaledVector(a.astronaut, leave)
      .addScaledVector(b.astronaut, arrive)
      .add(screen.set(Math.sin(k * 9) * 0.7, -0.5 + Math.sin(k * 7) * 0.4, portrait ? -9 : -9.5).multiplyScalar(cruise));
    const standing = (a.pose === "wave" ? 1 - arrive : 0) + (b.pose === "wave" ? arrive : 0);
    const drift = motion * (1 - standing) * (1 - fly * 0.6);
    local.y += Math.sin(clock * 0.8) * 0.1 * drift;
    local.x += Math.sin(clock * 0.53 + 1) * 0.07 * drift;
    astronaut.group.position.copy(local).applyMatrix4(camera.matrixWorld);
    qa.setFromEuler(a.turn).slerp(qb.setFromEuler(b.turn), toNext);
    flyingRoll.setFromAxisAngle(screen.set(0, 0, 1), Math.sin(k * 9 + 1.2) * 0.3);
    qa.slerp(flyingRoll.multiply(flying), fly);
    if (drift) qa.multiply(qb.setFromEuler(new THREE.Euler(Math.sin(clock * 0.45) * 0.07 * drift, Math.sin(clock * 0.37) * 0.16 * drift, Math.sin(clock * 0.5) * 0.07 * drift)));
    astronaut.group.quaternion.copy(camera.quaternion).multiply(qa);
    astronaut.update(a.pose, b.pose, toNext, fly, clock, motion);
    footShadow.material.uniforms.uA.value = smoothstep(standing, 0.75, 1);

    sun.target.position.copy(astronaut.group.position);
    sun.position.copy(astronaut.group.position).addScaledVector(SUN, 9);
    rim.target.position.copy(astronaut.group.position);
    rim.position.copy(astronaut.group.position).add(screen.set(6, 1.5, -6));

    // Đồ vật trôi lơ lửng, dạt ra khi con trỏ tới gần
    for (const f of floaters) {
      f.pivot.visible = t < 0.9;
      if (!f.pivot.visible) continue;
      const home = portrait ? f.tall : f.wide;
      const wide = portrait ? 1 : clamp(camera.aspect / 1.75, 0.6, 1.15);
      screen.copy(f.pivot.position).project(camera);
      const dx = (screen.x - pointer.x) * camera.aspect;
      const dy = screen.y - pointer.y;
      const force = motion * Math.max(0, 1 - Math.hypot(dx, dy) / 0.55);
      const angle = Math.atan2(dy, dx);
      f.push.x = damp(f.push.x, Math.cos(angle) * force * 1.1, 3, dt);
      f.push.y = damp(f.push.y, Math.sin(angle) * force * 1.1, 3, dt);
      f.pivot.position.set(
        home.x * wide + Math.sin(clock * 0.5 + f.phase) * 0.12 + f.push.x,
        home.y + Math.sin(clock * 0.7 + f.phase * 1.3) * 0.16 + f.push.y,
        home.z,
      );
      f.pivot.rotation.set(
        f.turn.x + Math.sin(clock * 0.4 + f.phase) * 0.2 + f.push.y,
        f.turn.y + Math.sin(clock * 0.3 + f.phase) * 0.35 + f.push.x,
        f.turn.z + Math.sin(clock * 0.35 + f.phase) * 0.15,
      );
    }

    // Hành tinh
    planets.forEach((p, n) => {
      p.group.visible = Math.abs(n + 1 - t) < 1.6;
      p.uniforms.uTime.value = clock;
    });
    planets[0].ball.rotation.y = clock * 0.03;
    planets[2].ball.rotation.y = clock * 0.05;
    const wanted = activeProject(scrollY);
    landmark = motion && !first ? damp(landmark, wanted, 5, dt) : wanted;
    spin.rotation.y = -(landmark / projects.length) * Math.PI * 2;

    stars.position.copy(camera.position);
    stars.material.uniforms.uTime.value = clock;
    dust.material.uniforms.uCam.value.copy(camera.position);
    dust.material.uniforms.uStretch.value.copy(velocity).multiplyScalar(0.05 / Math.max(dt, 0.008)).clampLength(0.06, 9);
    dust.material.uniforms.uPower.value = 0.3 + fly * 0.6;

    renderer.render(scene, camera);
  }

  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  observer.observe(document.body);
  addEventListener("pointermove", onPointer, { passive: true });
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    removeEventListener("pointermove", onPointer);
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) {
          if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
          m.dispose();
        }
      }
    });
    scene.environment?.dispose();
    renderer.dispose();
  };
}
