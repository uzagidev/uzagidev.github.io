import * as THREE from "three";
import { content, landmarks } from "../content";
import { introDone } from "../intro";
import { toolFocus } from "../toolFocus";
import { Astronaut } from "./astronaut";
import { Crate } from "./crates";
import { Hologram } from "./hologram";
import { MailShip } from "./mailship";
import { Meteors } from "./meteors";
import { breathe, nextFrame } from "./pace";
import { pickQuality } from "./quality";
import { makePlanet, makeRing, SUN } from "./planet";
import { makeLandmark } from "./moonprops";
import { makeProp } from "./props";
import { Rover } from "./rover";
import { NameTag } from "./nametag";
import { Ship } from "./ship";
import { makeCraft } from "./spacecraft";
import { makeDust, makeStars } from "./stars";

const { lerp, clamp, smoothstep, smootherstep, damp } = THREE.MathUtils;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Độ cao camera so với mặt đất và khoảng cách tới phi hành gia ở điểm hạ cánh. */
const EYE = 3.2;
const NEAR_WIDE = 12.2;
const NEAR_PORTRAIT = 8.4;
const HERO_WIDE = V(2.15, 0.4, -7.7);
const HERO_PORTRAIT = V(0.35, 0.1, -6.3);
/** Chỗ tàu đáp trên mặt đất (x, z), tính từ đỉnh hành tinh. */
const LANDING_WIDE = new THREE.Vector2(2.9, -2.4);
const LANDING_PORTRAIT = new THREE.Vector2(1.15, -3);
const shipScale = (portrait: boolean) => (portrait ? 0.72 : 1);

/** Một điểm dừng của hành trình; thứ tự khớp với các <section data-station>. */
interface Station {
  center: THREE.Vector3;
  radius: number;
  camera: THREE.Vector3;
  look: THREE.Vector3;
  /** Chỗ tàu đậu, trong hệ toạ độ camera. */
  ship: THREE.Vector3;
  shipTurn: THREE.Quaternion;
  /** Dời chủ thể trên màn hình ngang: tỉ lệ bề rộng, âm là sang trái. */
  shift: number;
}

const MARS = V(24, -6, -335);
const MARS_VIEW = V(-0.2, 0.3, 1);
/** Góc giữa hai thùng đồ nghề liền nhau, tính từ tâm Sao Hoả. */
const CRATE_STEP = 1.15;
/** Tỉ lệ của xe tự hành. */
const ROVER = 1.3;

const turn = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

function buildStations(portrait: boolean): Station[] {
  const planet = (center: THREE.Vector3, radius: number, distance: number, from: THREE.Vector3) => ({
    center,
    radius,
    camera: center.clone().addScaledVector(from.normalize(), distance),
    look: center.clone(),
  });
  // Điểm hạ cánh: camera đứng ngang tầm phi hành gia trên đỉnh hành tinh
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
      // Nhìn cao hơn tâm để chừa chỗ cho xe và đồ nghề ở đường chân trời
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
  const target = pmrem.fromScene(scene);
  pmrem.dispose();
  return target.texture;
}

const MIN_DPR = 0.6;
/** Logo mở đầu được giữ tới tối đa mốc này (mili giây) để chuẩn bị trước các cảnh sau. */
const CURTAIN = 2600;
/** Vào cảnh: tàu bay từ sau lưng người xem ra chỗ đậu. */
const ENTRANCE = 2.6;
/** Năm lần bấm liên tiếp, mỗi lần cách nhau không quá ngần này mili giây, thì có mưa sao băng. */
const CLICK_GAP = 450;

export interface SceneEvents {
  onReady: () => void;
  /** Gọi mỗi khi vị trí hành trình thay đổi, 0..4. */
  onTravel: (t: number) => void;
}

/** Dựng cảnh thành từng phần nhỏ, giữa các phần nhường luồng chính cho trình duyệt. Trả về hàm dọn dẹp. */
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
  // Kiểm lỗi shader buộc trình duyệt đứng chờ biên dịch xong, chỉ cần khi phát triển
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
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight("#7a4dff", 3.4);
  scene.add(sun, sun.target, rim, rim.target);

  const stars = makeStars(quality.stars, dpr);
  const dust = makeDust(small ? 500 : 1100);
  const meteors = new Meteors();
  const hologram = new Hologram();
  scene.add(stars, dust, meteors.mesh, hologram.group);

  await breathe();
  let stations = buildStations(false);

  // ---- Hành tinh ----
  const lite = small || quality.pixels < 2_000_000;
  const size = lite ? 512 : 768;
  const planets = [
    makePlanet("earth", size),
    // Nhìn gần và lâu nhất nên cần nét hơn các hành tinh khác
    makePlanet("moon", lite ? 640 : 1024, [lite ? "moon-small" : "moon", "moon-height"]),
    makePlanet("mars", size),
    makePlanet("enceladus", lite ? 512 : 1024),
    // Không phải điểm dừng: hiện trên bầu trời của Enceladus
    makePlanet("saturn", lite ? 256 : 384),
  ];
  planets.forEach((p, i) => {
    if (i < 4) p.group.position.copy(stations[i + 1].center);
    scene.add(p.group);
  });

  const saturn = planets[4];
  // Tỉ lệ thật: vành C bắt đầu ở 1,24 và vành A kết thúc ở 2,27 bán kính hành tinh
  const ring = makeRing(7.27, 13.3, 5.86);
  ring.rotation.x = -Math.PI / 2;
  ring.material.uniforms.uC.value = saturn.group.position;
  saturn.group.add(ring);
  // Hai cực dẹt 10% như thật
  saturn.ball.scale.y = saturn.halo.scale.y = 0.9;
  // Nghiêng cả nhóm 26,7 độ để sọc mây luôn song song với vành đai
  const tilt = THREE.MathUtils.degToRad(26.7);
  const pole = V(0.947 * Math.sin(tilt), Math.cos(tilt), 0.321 * Math.sin(tilt)).normalize();
  saturn.group.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, pole);
  // Việt Nam hướng về người xem khi vừa rời Trái Đất
  const VIETNAM = -THREE.MathUtils.degToRad(105 + 90);
  planets[0].group.rotation.set(0.22, 0, -0.12);

  const makeGroundShadow = (parent: THREE.Object3D, radius: number) => {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uA: { value: 0 } },
        vertexShader:
          "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "uniform float uA; varying vec2 v; void main(){ gl_FragColor=vec4(.02,.04,.09,smoothstep(1.,.1,length(v))*.65*uA); }",
      }),
    );
    parent.add(mesh);
    return mesh;
  };

  await breathe();
  // Mỗi dự án là một cột mốc cắm trên hành tinh Dự án
  const LATITUDE = 0.66;
  /** Trái cây lơ lửng cách mặt đất ngần này. */
  const HOVER = 1;
  const spin = new THREE.Group();
  planets[1].group.rotation.x = 0.06;
  planets[1].group.add(spin);
  spin.add(planets[1].ball);
  // Nửa quen thuộc của Mặt Trăng ứng với dự án đầu tiên
  planets[1].ball.rotation.y = -Math.PI / 2;
  /** Khoảng cách từ tâm hành tinh để vật vừa chạm mặt cầu, không điểm nào lún xuống. */
  const restingHeight = (object: THREE.Object3D, radius: number) => {
    let rest = 0;
    const p = new THREE.Vector3();
    object.updateMatrixWorld(true);
    object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const points = o.geometry.getAttribute("position");
      for (let n = 0; n < points.count; n++) {
        p.fromBufferAttribute(points, n).applyMatrix4(o.matrixWorld);
        const across = p.x * p.x + p.y * p.y;
        if (across < radius * radius) rest = Math.max(rest, Math.sqrt(radius * radius - across) - p.z);
      }
    });
    return rest;
  };
  const beacons: THREE.Object3D[] = [];
  const fruits: { pivot: THREE.Object3D; home: THREE.Vector3; phase: number }[] = [];
  for (const [i, name] of landmarks.entries()) {
    await breathe();
    const angle = (i / landmarks.length) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.set(-LATITUDE, angle, 0, "YXZ");
    const mark = makeLandmark[name]();
    // Ngả nhẹ ra sau cho dễ nhìn
    mark.rotation.x = Math.PI / 2 - { dragonfruit: 0.1, watermelon: 0.05, mangosteen: 0.1, pineapple: 0.1 }[name];
    mark.scale.setScalar({ dragonfruit: 1.95, watermelon: 2, mangosteen: 2.15, pineapple: 1.95 }[name]);
    mark.position.z = restingHeight(mark, 12) + HOVER;
    // Tách các trái ra xa nhau một chút cho có cảm giác không trọng lực
    mark.children.forEach((fruit, n) => {
      fruit.position.x *= 1.4;
      fruit.position.z *= 1.3;
      fruit.position.y += n * 0.16;
      fruits.push({ pivot: fruit, home: fruit.position.clone(), phase: i * 1.7 + n * 2.4 });
    });
    const shade = makeGroundShadow(holder, 1);
    // Bóng đổ lệch về phía người xem nên thấy được khoảng hở bên dưới trái cây
    shade.rotation.x = 0.2;
    shade.position.set(0, -12.03 * Math.sin(0.2), 12.03 * Math.cos(0.2));
    const [wide, deep] = { dragonfruit: [3.1, 2.6], watermelon: [3.3, 2.8], mangosteen: [3.7, 3.1], pineapple: [2.9, 2.3] }[name];
    shade.scale.set(wide * 0.85, deep * 0.5, 1);
    shade.material.uniforms.uA.value = 1.15;
    holder.add(mark);
    spin.add(holder);
    beacons.push(mark);
  }

  // Xe tự hành đứng yên gần đỉnh Sao Hoả, hành tinh lăn bên dưới đưa từng thùng đồ tới
  await breathe();
  const mars = planets[2];
  const roll = new THREE.Group();
  const rover = new Rover(9);
  const roverSpot = new THREE.Group();
  {
    const toward = MARS_VIEW.clone().normalize();
    const right = V(0, 1, 0).cross(toward).normalize();
    // Ngả đường chạy về phía người xem để thấy cả mặt đất
    const top = toward.clone().cross(right).multiplyScalar(Math.cos(0.36)).addScaledVector(toward, Math.sin(0.36));
    mars.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, top, right.clone().cross(top)));
    // Chỏm băng nằm lệch khỏi đường xe chạy
    mars.ball.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.77, 0.3, 0.56).normalize());
    roll.add(mars.ball);
    roverSpot.rotation.z = 0.23;
    rover.group.position.y = 9;
    rover.group.scale.setScalar(ROVER);
    const shade = makeGroundShadow(roverSpot, 1);
    shade.position.y = 9.04;
    shade.rotation.x = -Math.PI / 2;
    shade.scale.set(2.6, 1.6, 1);
    shade.material.uniforms.uA.value = 1.3;
    roverSpot.add(rover.group);
    mars.group.add(roll, roverSpot);
  }
  const crates: Crate[] = [];
  for (const [i, { items }] of content.vi.tools.groups.entries()) {
    await breathe();
    const crate = new Crate(i, items);
    const holder = new THREE.Group();
    holder.rotation.z = -i * CRATE_STEP - 0.2;
    crate.group.position.y = 8.95;
    crate.group.rotation.y = -0.22;
    crate.group.scale.setScalar(1.18);
    const shade = makeGroundShadow(holder, 1);
    shade.position.y = 9.04;
    shade.rotation.x = -Math.PI / 2;
    shade.scale.set(1.85, 1.4, 1);
    shade.material.uniforms.uA.value = 1.3;
    holder.add(crate.group);
    roll.add(holder);
    crates.push(crate);
  }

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
  const footShadow = makeGroundShadow(planets[3].group, 0.7);
  const shipShadow = makeGroundShadow(planets[3].group, 2);

  // ---- Đồ vật trôi quanh phi hành gia ở phần mở đầu ----
  const layout = [
    {
      make: makeProp.keyboard,
      wide: V(-3.1, 1.75, 1.6),
      tall: V(-1.5, 3.1, 0),
      scale: 0.82,
      turn: V(-0.25, 0.45, 0.22),
    },
    {
      make: makeProp.laptop,
      wide: V(5.6, 1.75, 0),
      tall: V(2.0, 3.2, -1),
      scale: 0.95,
      turn: V(0.35, -0.6, -0.25),
    },
    {
      make: makeProp.bike,
      wide: V(-5.9, -0.5, -2),
      tall: V(-2.1, -1.1, 0),
      scale: 1.05,
      turn: V(0.1, 0.5, 0.3),
    },
    {
      make: makeProp.headphones,
      wide: V(-0.55, 2.5, -3),
      tall: V(0.4, 5.2, -3),
      scale: 1,
      turn: V(0.2, 0.55, -0.25),
    },
    {
      make: makeProp.mouse,
      wide: V(-3.0, 0.3, 0.5),
      tall: V(0.15, -2.5, 0),
      scale: 0.85,
      turn: V(1.05, 0.35, 0.5),
    },
    {
      make: makeProp.mug,
      wide: V(4.5, -0.85, 1.6),
      tall: V(2.0, -0.9, 1),
      scale: 0.85,
      turn: V(0.2, 0.3, -0.45),
    },
  ];
  const makeFloater = (f: (typeof layout)[number], i: number) => {
    const object = f.make();
    const pivot = new THREE.Group();
    const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    object.position.sub(center);
    pivot.add(object);
    pivot.scale.setScalar(f.scale);
    scene.add(pivot);
    return { ...f, pivot, push: V(0, 0, 0), drift: V(0, 0, 0), speed: V(0, 0, 0), whirl: 0, phase: i * 1.9 };
  };
  const floaters: ReturnType<typeof makeFloater>[] = [];
  for (const [i, f] of layout.entries()) {
    await breathe();
    floaters.push(makeFloater(f, i));
  }

  // ---- Tàu thật mà con người đã phóng lên, trôi ở khoảng trống dọc đường ----
  // at: chặng và phần đường đã bay (tallAt: trên màn hình dọc, nếu khác). wide/tall: chỗ trên màn hình (-1..1) và khoảng cách tới camera ở thời điểm đó
  const fleet = [
    {
      name: "station" as const,
      make: makeCraft.station,
      at: 1,
      wide: V(0.62, -0.6, 21),
      tall: V(-0.62, 0.72, 21),
      scale: 1.05,
      turn: V(0.75, 0.5, 0.2),
    },
    {
      name: "hubble" as const,
      make: makeCraft.hubble,
      at: 1,
      wide: V(0.3, 0.56, 25),
      tall: V(0.45, -0.74, 24),
      scale: 1,
      turn: V(0.35, 0.5, 0.3),
    },
    {
      name: "sputnik" as const,
      make: makeCraft.sputnik,
      at: 1.5,
      wide: V(-0.45, 0.35, 16),
      tall: V(0.45, 0.5, 18),
      scale: 1,
      turn: V(0.2, 0.5, -0.35),
    },
    {
      name: "webb" as const,
      make: makeCraft.webb,
      at: 2,
      wide: V(-0.6, -0.62, 21),
      tall: V(0.5, -0.87, 34),
      scale: 1,
      turn: V(0.35, 0.6, 0.12),
    },
    {
      name: "juno" as const,
      make: makeCraft.juno,
      at: 3,
      tallAt: 2.5,
      wide: V(0.42, -0.7, 22),
      tall: V(-0.45, 0.5, 20),
      scale: 0.85,
      turn: V(-0.25, -0.5, 0.2),
    },
    {
      name: "voyager" as const,
      make: makeCraft.voyager,
      at: 4,
      tallAt: 3.5,
      wide: V(0.69, 0.56, 27),
      tall: V(0.35, 0.55, 19),
      scale: 1.1,
      turn: V(0.1, -0.5, 0.15),
    },
  ].map((f, i) => ({
    ...f,
    when: f.at,
    pivot: new THREE.Group(),
    home: V(0, 0, 0),
    facing: new THREE.Quaternion(),
    phase: i * 2.3,
  }));
  for (const craft of fleet) {
    await breathe();
    craft.pivot.add(craft.make());
    craft.pivot.scale.setScalar(craft.scale);
    scene.add(craft.pivot);
  }

  await breathe();
  const astronaut = new Astronaut();
  await breathe();
  const ship = new Ship();
  await breathe();
  scene.add(astronaut.group, ship.group);
  const mailShip = new MailShip(scene, camera, canvas);
  const nameTag = new NameTag(canvas);

  // ---- Bố cục trang -> hành trình ----
  let width = 1;
  let height = 1;
  let portrait = false;
  let holds: [number, number][] = [];
  let marks: number[] = [];
  let toolMarks: number[] = [];
  /** Mép dưới của form liên hệ khi mục đó nằm trọn trên màn hình. */
  let formBottom = 0;
  let curves: THREE.CatmullRomCurve3[] = [];

  function measure() {
    // Đặt lại kích thước là cấp phát lại cả khung vẽ, chỉ làm khi thật sự đổi
    if (width !== canvas.clientWidth || height !== canvas.clientHeight)
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    portrait = width / height < 0.95;
    camera.aspect = width / height;
    dust.material.uniforms.uView.value.set(width, height);
    stations = buildStations(portrait);
    saturn.group.position.copy(stations[4].center).add(portrait ? V(18, 4, -115) : V(-29, 9.5, -60));
    curves = stations.slice(0, -1).map((s, i) => {
      const next = stations[i + 1];
      const side = Math.sign(next.center.x - s.center.x);
      const pass = s.center.clone().add(V(side * s.radius * 2.1, s.radius * 0.5, s.radius * 0.3));
      const approach = next.camera
        .clone()
        .lerp(pass, 0.4)
        .add(V(0, 4, 0));
      return new THREE.CatmullRomCurve3([s.camera, pass, approach, next.camera], false, "centripetal");
    });
    placeFleet();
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
    const form = document.querySelector(".contact-form #form-status");
    const landing = form?.closest("section");
    formBottom = form && landing ? form.getBoundingClientRect().top - landing.getBoundingClientRect().top : 0;
    const middles = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)].map((el) => top(el) + el.offsetHeight / 2);
    marks = middles("[data-project]");
    toolMarks = middles("[data-tools]");
  }

  /** Độ dời khung hình theo chiều dọc ở từng điểm dừng, chừa chỗ cho chữ. */
  const liftAt = (n: number) => (!portrait || n === stations.length - 1 ? 0 : n === 0 ? 0.03 : 0.185);

  /** Đặt các tàu thật vào đúng chỗ trên màn hình tính theo tư thế camera ở chặng của chúng. */
  function placeFleet() {
    const eye = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    for (const craft of fleet) {
      craft.when = (portrait && craft.tallAt) || craft.at;
      const i = Math.min(Math.floor(craft.when), stations.length - 2);
      // Chặng cuối dành một phần để đáp nên bay nhanh hơn
      const leg = Math.min(1, (craft.when - i) / (i === stations.length - 2 ? 0.74 : 1));
      const [a, b] = [stations[i], stations[i + 1]];
      const ease = smootherstep(leg, 0, 1);
      curves[i].getPoint(ease, eye.position);
      eye.lookAt(look.lerpVectors(a.look, b.look, smoothstep(leg, 0.04, 0.6)));
      const still = Number.isInteger(craft.when) ? 1 : 0;
      const half = Math.tan(THREE.MathUtils.degToRad(still ? 20 : 27)) / (portrait ? Math.min(1, camera.aspect * 1.25) : 1);
      const { x, y, z } = portrait ? craft.tall : craft.wide;
      const shift = portrait ? 0 : lerp(a.shift, b.shift, ease) * still;
      craft.home
        .set((x - 2 * shift) * half * camera.aspect * z, (y - 2 * lerp(liftAt(i), liftAt(i + 1), ease)) * half * z, -z)
        .applyQuaternion(eye.quaternion)
        .add(eye.position);
      craft.facing.copy(eye.quaternion);
    }
  }

  /** 0..n-1; phần lẻ nghĩa là đang bay giữa hai điểm dừng. */
  function journey(y: number) {
    for (let i = 0; i < holds.length; i++) {
      if (y < holds[i][0]) return i - 1 + (y - holds[i - 1][1]) / (holds[i][0] - holds[i - 1][1]);
      if (y <= holds[i][1]) return i;
    }
    return holds.length - 1;
  }

  /** Mục đang nằm giữa màn hình, có nội suy khi cuộn giữa hai mục. */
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

  // ---- Bấm chuột / chạm ----
  const INTERACTIVE = "a, button, input, textarea, label";
  let overControl = false;
  let clicks = 0;
  let lastClick = 0;
  let greeted = -10;
  /** Phi hành gia đang ở ngoài tàu và đứng yên. */
  let outside = false;
  /** Đang dừng ở Sao Hoả. */
  let atMars = false;
  const probe = new THREE.Vector3();
  const UP = V(0, 1, 0);
  const click = new THREE.Vector2();
  const spot = new THREE.Vector3();

  /** Vật thể có tâm và nửa khung (đơn vị cảnh) có nằm dưới điểm p không. */
  function touches(p: THREE.Vector2, center: THREE.Vector3, halfWidth: number, halfHeight: number) {
    const reach = 1 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * center.distanceTo(camera.position));
    spot.copy(center).project(camera);
    return (
      spot.z < 1 && Math.abs(spot.x - p.x) * camera.aspect < halfWidth * reach && Math.abs(spot.y - p.y) < halfHeight * reach
    );
  }
  const floaterAt = (p: THREE.Vector2) =>
    floaters.find((f) => f.pivot.visible && touches(p, f.pivot.position, 1.15 * f.scale, 0.95 * f.scale));
  const linkAt = (p: THREE.Vector2) =>
    hologram.contains(p, camera)
      ? document.querySelectorAll("[data-project]")[hologram.active]?.querySelector<HTMLAnchorElement>("a[href]")
      : null;
  /** Đồ nghề đang bay trên thùng mở nằm dưới điểm p: [nhóm, món]. */
  const toolAt = (p: THREE.Vector2): [number, number] | null => {
    for (const [g, crate] of crates.entries())
      if (atMars && crate.open > 0.9)
        for (const [i, tool] of crate.tools.entries())
          if (touches(p, tool.pivot.getWorldPosition(probe), 0.68, 0.68)) return [g, i];
    return null;
  };
  const roverAt = (p: THREE.Vector2) =>
    atMars && touches(p, rover.group.getWorldPosition(probe).addScaledVector(UP, 1.2), 1.7, 1.4);
  /** Tàu thật nằm dưới điểm p; tàu ở xa vẫn có vùng bấm đủ rộng cho ngón tay. */
  const craftAt = (p: THREE.Vector2) =>
    fleet.find(({ pivot, scale }) => {
      if (!pivot.visible) return false;
      const away = pivot.position.distanceTo(camera.position);
      const least = (22 / height) * 2 * away * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const reach = Math.max(1.35 * scale, least);
      return away < 45 && touches(p, pivot.position, reach, reach);
    });
  const astronautAt = (p: THREE.Vector2) => outside && touches(p, astronaut.group.position, 0.8, 1.6);

  const onOver = (e: PointerEvent) => {
    overControl = e.target instanceof Element && !!e.target.closest(INTERACTIVE);
  };
  /** Bấm menu thì cảnh nhảy thẳng tới nơi: trong ngần này khung hình tới, mọi chuyển động về đích ngay. */
  let cutFrames = 0;
  const onLink = (e: Event) => {
    if (e.type === "popstate" || (e.target instanceof Element && e.target.closest('a[href^="#"]'))) cutFrames = 4;
  };
  const onClick = (e: MouseEvent) => {
    // Bấm bằng bàn phím hoặc do code gọi không có toạ độ thật
    if (!e.isTrusted || e.detail === 0) return;
    clicks = e.timeStamp - lastClick < CLICK_GAP ? clicks + 1 : 1;
    lastClick = e.timeStamp;
    if (clicks === 5) {
      clicks = 0;
      if (!reduced.matches) meteors.start();
      getSelection()?.removeAllRanges();
    }
    if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
    click.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
    const link = linkAt(click);
    if (link) return link.click();
    nameTag.hide();
    const craft = craftAt(click);
    // Phi hành gia đứng trước thì ưu tiên phi hành gia
    if (craft && !astronautAt(click)) nameTag.show(craft.name, craft.pivot, 1.2 * craft.scale);
    if (reduced.matches) return;
    if (astronautAt(click)) {
      if (clock - greeted > 2.4) greeted = clock;
      return;
    }
    const picked = toolAt(click);
    if (picked) return void (crates[picked[0]].tools[picked[1]].whirl = 1);
    if (roverAt(click)) return rover.hop();
    const hit = floaterAt(click);
    if (!hit) return;
    // Đẩy ra xa điểm chạm và lùi vào trong, xoay vài vòng rồi trôi về
    spot.copy(hit.pivot.position).project(camera);
    const dx = (spot.x - click.x) * camera.aspect;
    const dy = spot.y - click.y;
    const far = Math.max(Math.hypot(dx, dy), 0.05);
    hit.speed.add(spot.set((dx / far) * 2.6, (dy / far) * 2.6, -7));
    hit.whirl = 1;
  };

  let entrance = 1;
  let entering = false;
  introDone.then(() => (entering = true));
  const order = planets.map((_, n) => n);
  /** Phần của cảnh đã biên dịch xong, chờ nạp dần lên card đồ hoạ. */
  const queue: THREE.Object3D[] = [];
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  /** Đánh dấu việc nặng vừa gửi, để biết lúc nào card đồ hoạ làm xong. */
  function mark() {
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
  function gpuBusy() {
    if (!fence) return false;
    if (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    gl.deleteSync(fence);
    fence = null;
    return false;
  }
  let reported = -1;
  let rush = 0;
  let t = -1;
  let landmark = 0;
  let trip = 0;
  let hovered: [number, number] | null = null;
  let last = performance.now();
  let clock = 0;
  let raf = 0;
  let stopped = false;
  /** Thời gian các khung hình gần đây, để biết máy có theo kịp không. */
  const pace: number[] = [];
  let before = 0;
  let useless = 0;
  function adapt(elapsed: number) {
    // Bỏ qua lúc trang vừa bị ẩn hoặc đang còn chuẩn bị ở nền
    if (elapsed > 400 || preparing || useless > 1 || dpr <= MIN_DPR) return;
    if (pace.push(elapsed) < 24) return;
    const typical = pace.sort((p, q) => p - q)[12];
    pace.length = 0;
    if (typical < 21) return void (before = 0);
    // Giảm mà không nhanh hơn thì lỗi không nằm ở số điểm ảnh, đừng làm mờ thêm
    if (before && typical > before * 0.93) useless++;
    before = typical;
    dpr = Math.max(MIN_DPR, dpr * clamp(Math.sqrt(16 / typical), 0.65, 0.88));
    renderer.setPixelRatio(dpr);
    stars.material.uniforms.uDpr.value = dpr;
  }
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
  // Đuôi tàu quay về camera, hơi ngửa để thấy vòm kính
  const boardingTurn = turn(0.3, -0.7, 0.05);
  const cruising = turn(0.3, 0, 0).multiply(turn(0, Math.PI, 0));

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const elapsed = now - last;
    const dt = Math.min(elapsed / 1000, 0.05);
    last = now;
    const motion = reduced.matches ? 0 : 1;
    clock += dt * motion;

    // Vẽ dần bề mặt hành tinh, gần chỗ đang đứng làm trước; sắp tới nơi mà chưa xong thì vẽ gấp
    const away = (n: number) => Math.abs(Math.min(n + 1, 4) - t);
    const pending = order.filter((n) => planets[n].ready && !planets[n].baked).sort((p, q) => away(p) - away(q))[0];
    if (!gpuBusy()) {
      if (pending !== undefined && (away(pending) < 1.2 || !queue.length)) {
        planets[pending].bake(renderer);
        mark();
      } else if (queue.length) {
        preload(queue.shift()!);
        mark();
      } else if (!hologram.warm(renderer) && planets.every((p) => p.baked || p.failed)) {
        preparing = false;
      }
    }
    adapt(elapsed);
    meter?.(elapsed, `chặng ${t.toFixed(2)}, độ nét ${dpr.toFixed(2)}${preparing ? ", đang chuẩn bị nền" : ""}`);

    const goal = journey(scrollY);
    const first = t < 0;
    const cut = first || !motion || cutFrames > 0;
    if (cutFrames) cutFrames--;
    // Giảm chuyển động: nhảy thẳng tới điểm dừng gần nhất, không bay
    t = !motion ? Math.round(goal) : cut ? goal : damp(t, goal, 5.5, dt);
    if (Math.abs(t - goal) < 0.0004) t = goal;
    if (t !== reported) onTravel((reported = t));
    // Chỉ diễn màn vào cảnh khi người xem đang ở đầu trang
    if (first) entrance = motion && t < 0.02 ? 0 : 1;
    if (entering) entrance = t > 0.05 || !motion ? 1 : Math.min(1, entrance + dt / ENTRANCE);
    const i = Math.min(Math.floor(t), stations.length - 2);
    const k = t - i;
    const a = stations[i];
    const b = stations[i + 1];
    const boarding = i === 0;
    const landing = i === stations.length - 2;
    // Chặng đầu dành đoạn mở màn để lên tàu, chặng cuối dành đoạn kết để đáp và bước ra
    const leg = boarding ? clamp((k - 0.34) / 0.66, 0, 1) : landing ? clamp(k / 0.74, 0, 1) : k;
    const ease = smootherstep(leg, 0, 1);
    const fly = smoothstep(leg, 0.03, 0.24) * (1 - smoothstep(leg, 0.74, 0.97));

    // Camera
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
    // Màn hình thấp: hạ cảnh đáp xuống để phi hành gia không nằm sau ô nhập email
    const drop = clamp((formBottom + 2) / height - 0.5, 0, 0.2);
    const lift = (n: number) => (n === stations.length - 1 ? -drop : liftAt(n));
    const upward = lerp(lift(i), lift(i + 1), ease);
    camera.setViewOffset(width, height, -across * width, upward * height, width, height);
    camera.updateMatrixWorld();

    velocity.subVectors(camera.position, previous);
    if (cut || velocity.length() > 60) velocity.set(0, 0, 0);
    previous.copy(camera.position);
    // Cuộn càng nhanh, sao kéo vệt càng dài và lửa đẩy càng mạnh
    rush = damp(rush, fly * smoothstep(velocity.length() / Math.max(dt, 0.008), 35, 190), 5, dt);

    // Tàu: vọt lên trước, camera đuổi theo, rồi vào chỗ đậu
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
    // Đáp thẳng đứng xuống mặt đất
    const touchdown = landing ? smoothstep(k, 0.56, 0.8) : 0;
    if (landing) local.y += arrive * (1 - touchdown) * 2.6;
    const hover = motion * (landing ? 1 - touchdown : 1) * (1 - fly * 0.5);
    local.y += Math.sin(clock * 0.8 + 2) * 0.12 * hover;
    const arriving = 1 - (1 - entrance) ** 3;
    if (entrance < 1) local.lerp(screen.set(portrait ? 1.6 : 3.4, 1.9, 2.5), 1 - arriving);
    ship.group.position.copy(local).applyMatrix4(camera.matrixWorld);
    if (entrance < 1) qa.slerp(cruising, 1 - smoothstep(entrance, 0.35, 1));
    qa.slerp(b.shipTurn, smoothstep(leg, 0.5, 0.95));
    qb.setFromEuler(euler.set(0, 0, Math.sin(leg * 9 + 1.2) * 0.32)).multiply(cruising);
    qa.slerp(qb, fly);
    qa.multiply(qb.setFromEuler(euler.set(Math.sin(clock * 0.6) * 0.03 * hover, 0, Math.sin(clock * 0.5) * 0.05 * hover)));
    ship.group.quaternion.copy(camera.quaternion).multiply(qa);
    ship.group.scale.setScalar(size);
    ship.group.updateMatrixWorld();
    const hop = boarding ? 1 - smoothstep(k, 0.1, 0.27) : landing ? smoothstep(k, 0.83, 0.97) : 0;
    const open = boarding ? smoothstep(k, 0.05, 0.13) * (1 - smoothstep(k, 0.26, 0.33)) : landing ? smoothstep(k, 0.77, 0.84) : 0;
    const descend = landing ? smoothstep(k, 0.55, 0.62) * (1 - smoothstep(k, 0.76, 0.8)) * 0.45 : 0;
    ship.update(
      Math.max(fly * (1 + rush * 1.1), descend, 1.5 * (1 - smoothstep(entrance, 0.5, 1)), boarding ? pickup * leave * 0.25 : 0),
      open,
      landing ? smoothstep(k, 0.5, 0.64) : 0,
      clock,
    );

    // Phi hành gia: ngồi trong khoang lái, chỉ ra ngoài ở đầu và cuối hành trình
    if (boarding) local.copy(portrait ? HERO_PORTRAIT : HERO_WIDE);
    else local.set(portrait ? -0.75 : -0.5, Astronaut.FOOT - EYE - 0.02, portrait ? -NEAR_PORTRAIT : -NEAR_WIDE);
    const adrift = boarding ? motion : 0;
    local.y += Math.sin(clock * 0.8) * 0.1 * adrift;
    local.x += Math.sin(clock * 0.53 + 1) * 0.07 * adrift;
    local.applyMatrix4(camera.matrixWorld);
    seat.copy(Ship.SEAT).applyMatrix4(ship.group.matrixWorld);
    astronaut.group.position.lerpVectors(seat, local, hop);
    // Vòng cung nhảy qua thành khoang
    astronaut.group.position.y += Math.sin(hop * Math.PI) * 1.5 * size;
    // Được bấm vào: đang trôi thì vẫy tay chào, đã đáp thì nhảy lên một cái
    outside = boarding ? hop > 0.98 : hop > 0.99;
    const since = outside ? clock - greeted : 10;
    const greet = smoothstep(since, 0, 0.35) * (1 - smoothstep(since, 1.9, 2.4));
    const jump = boarding ? 0 : Math.sin(clamp(since / 0.9, 0, 1) * Math.PI);
    astronaut.group.position.y += jump * 0.4;
    // Đầu quay theo con trỏ
    screen.copy(astronaut.group.position).project(camera);
    const watching = motion && outside && Math.abs(pointer.x) <= 1 ? 1 : 0;
    gaze.x = damp(gaze.x, watching * clamp((pointer.x - screen.x) * camera.aspect * 0.75, -0.75, 0.75), 6, dt);
    gaze.y = damp(gaze.y, watching * clamp((pointer.y - screen.y - 0.2) * 0.6, -0.4, 0.4), 6, dt);
    if (boarding)
      qb.setFromEuler(
        euler.set(
          0.12 + Math.sin(clock * 0.45) * 0.07 * adrift,
          -0.38 + Math.sin(clock * 0.37) * 0.16 * adrift,
          -0.2 + Math.sin(clock * 0.5) * 0.07 * adrift,
        ),
      );
    // Nhảy kèm một vòng xoay; giữ thấp để không khuất sau form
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
      clock,
      motion,
      gaze,
    );
    footShadow.material.uniforms.uA.value = landing ? smoothstep(k, 0.92, 0.98) * (1 - jump * 0.7) : 0;
    shipShadow.material.uniforms.uA.value = touchdown;

    sun.target.position.lerpVectors(ship.group.position, astronaut.group.position, boarding ? hop : hop * 0.5);
    sun.position.copy(sun.target.position).addScaledVector(SUN, 11);
    // Bóng nhạt bớt khi đứng cạnh nhau để không loang lên mũi tàu
    sun.shadow.intensity = landing ? 1 - hop * 0.7 : 1;
    rim.target.position.copy(sun.target.position);
    rim.position.copy(sun.target.position).add(screen.set(6, 1.5, -6));

    // Đồ vật trôi lơ lửng, dạt ra khi con trỏ tới gần
    for (const [n, f] of floaters.entries()) {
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
      // Cú đẩy khi bị bấm: trôi đi theo quán tính rồi được kéo nhẹ về chỗ cũ
      f.speed.addScaledVector(f.drift, -1.6 * dt).multiplyScalar(Math.exp(-1.3 * dt));
      f.drift.addScaledVector(f.speed, dt);
      f.whirl = damp(f.whirl, 0, 0.9, dt);
      f.pivot.position.set(
        home.x * wide + Math.sin(clock * 0.5 + f.phase) * 0.12 + f.push.x + f.drift.x,
        home.y + Math.sin(clock * 0.7 + f.phase * 1.3) * 0.16 + f.push.y + f.drift.y,
        home.z + f.drift.z,
      );
      // Khi tàu cất cánh, đồ vật dạt sang hai bên và nhỏ dần trước ống kính
      const shown = smootherstep(entrance * 1.5 - n * 0.09, 0, 1);
      const part = (1 + smoothstep(k, 0.34, 0.7) * 2.2) * lerp(0.55, 1, shown);
      f.pivot.position.x *= part;
      f.pivot.position.y *= part;
      f.pivot.scale.setScalar(
        f.scale * Math.max(shown, 0.001) * Math.max(0.001, smoothstep(f.pivot.position.distanceTo(camera.position), 2.5, 6)),
      );
      f.pivot.rotation.set(
        f.turn.x + Math.sin(clock * 0.4 + f.phase) * 0.2 + f.push.y,
        f.turn.y + Math.sin(clock * 0.3 + f.phase) * 0.35 + f.push.x + f.whirl * Math.PI * 4,
        f.turn.z + Math.sin(clock * 0.35 + f.phase) * 0.15,
      );
    }

    // Tàu thật: trôi và xoay rất chậm quanh chỗ của mình
    for (const craft of fleet) {
      craft.pivot.visible = Math.abs(craft.when - t) < 0.7;
      if (!craft.pivot.visible) continue;
      const beat = clock * 0.22 + craft.phase;
      craft.pivot.position.copy(craft.home);
      craft.pivot.position.x += Math.sin(beat) * 0.35;
      craft.pivot.position.y += Math.sin(beat * 1.4) * 0.22;
      euler.set(craft.turn.x + Math.sin(beat * 0.9) * 0.14, craft.turn.y + Math.sin(beat * 0.7) * 0.3, craft.turn.z);
      craft.pivot.quaternion.copy(craft.facing).multiply(qa.setFromEuler(euler));
    }

    // Hành tinh
    planets.forEach((p, n) => {
      p.group.visible = p.baked && Math.abs(Math.min(n + 1, 4) - t) < 1.6;
      p.uniforms.uTime.value = clock;
    });
    planets[0].ball.rotation.y = VIETNAM + clock * 0.012;
    saturn.ball.rotation.y = clock * 0.05;
    const wanted = activeOf(marks, scrollY);
    landmark = cut ? wanted : damp(landmark, wanted, 5, dt);
    spin.rotation.y = -(landmark / landmarks.length) * Math.PI * 2;

    // Trái cây trôi lơ lửng, mỗi trái một nhịp
    if (planets[1].group.visible)
      for (const { pivot, home, phase } of fruits) {
        pivot.position.set(
          home.x + Math.sin(clock * 0.5 + phase) * 0.05,
          home.y + Math.sin(clock * 0.9 + phase) * 0.13,
          home.z + Math.cos(clock * 0.4 + phase) * 0.05,
        );
        pivot.rotation.set(Math.sin(clock * 0.6 + phase) * 0.16, clock * 0.25 + phase, Math.sin(clock * 0.5 + phase * 2) * 0.16);
      }

    // Xe tự hành và các thùng đồ nghề
    atMars = Math.abs(t - 3) < 0.05;
    if (mars.group.visible) {
      const next = activeOf(toolMarks, scrollY);
      const old = cut ? next : trip;
      trip = cut ? next : damp(trip, next, 3.6, dt);
      if (Math.abs(trip - next) < 0.0005) trip = next;
      roll.rotation.z = trip * CRATE_STEP;
      const road = CRATE_STEP * 9;
      const here = Math.round(trip);
      const near = 1 - smoothstep(Math.abs(t - 3), 0.04, 0.2);
      const parked = near * (1 - smoothstep(Math.abs(trip - here), 0.06, 0.22));
      const focus = hovered ?? [toolFocus.group, toolFocus.item];
      crates.forEach((crate, n) =>
        crate.update(n === here && parked > 0.5 ? 1 : 0, n === focus[0] ? focus[1] : -1, dt, clock, !motion, cut),
      );
      rover.pixels = height * dpr;
      rover.update((trip * road) / ROVER, ((trip - old) * road) / ROVER, crates[here].open, dt, clock);
    }

    // Màn chiếu ảnh dự án, lơ lửng trước Mặt Trăng
    const at = clamp(Math.round(landmark), 0, beacons.length - 1);
    spin.updateMatrixWorld();
    beacons[at].getWorldPosition(target);
    local.set(portrait ? 1.1 : 1.5, (portrait ? -0.5 : -0.7) + Math.sin(clock * 0.7) * 0.12, 15.5);
    screen.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(local.x);
    seat.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(local.y);
    screen.add(seat).add(stations[2].center);
    seat.setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(local.z);
    screen.add(seat);
    qa.copy(camera.quaternion).multiply(
      qb.setFromEuler(euler.set(-0.08 - parallax.y * 0.12, (portrait ? -0.14 : -0.24) + parallax.x * 0.2, 0)),
    );
    hologram.update(
      landmark,
      1 - smoothstep(Math.abs(t - 2), 0.01, 0.1),
      target,
      screen,
      qa,
      portrait ? 1.15 : 1.28,
      clock,
      cut ? 0 : dt,
    );
    if (Math.abs(pointer.x) <= 1) {
      const link = !overControl && linkAt(pointer);
      const over = overControl ? null : toolAt(pointer);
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
        (!overControl &&
          (!!craftAt(pointer) ||
            (motion > 0 && (astronautAt(pointer) || roverAt(pointer) || (t < 0.3 && !!floaterAt(pointer))))));
      document.body.style.cursor = hot ? "pointer" : "";
    }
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

  // Hành tinh gần chỗ người xem đang đứng phải xong trước khi hiện cảnh
  const nearest = Math.round(journey(scrollY));
  const urgent = nearest < 2 ? [0] : [nearest - 1, nearest - 2, ...(nearest === 4 ? [4] : [])];
  /** Vẽ thử một phần của cảnh vào vài điểm ảnh, để hình khối và ảnh của nó nằm sẵn trên card đồ hoạ. */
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
    // Chỉ nạp trước những gì sắp nhìn thấy. Đợi card đồ hoạ xong phần này mới gửi phần kế,
    // vì gửi dồn một lúc thì cả trang phải đứng chờ
    const settled = async () => {
      do await nextFrame();
      while (!stopped && gpuBusy());
    };
    const prepared = Promise.all(urgent.map((n) => planets[n].prepare(renderer)));
    const later = new Set<THREE.Object3D>([hologram.group, meteors.mesh, mailShip.object]);
    planets.forEach((p, n) => !urgent.includes(n) && later.add(p.group));
    if (nearest > 0) floaters.forEach((f) => later.add(f.pivot));
    fleet.forEach((craft) => Math.abs(craft.when - nearest) > 0.7 && later.add(craft.pivot));
    const parts = scene.children.filter((o) => !(o instanceof THREE.Light) && o !== sun.target && o !== rim.target);
    for (const part of parts) {
      if (later.has(part)) continue;
      await renderer.compileAsync(part, camera, scene);
      if (stopped) return;
      preload(part);
      mark();
      await settled();
    }
    const paint = async (n: number, until = Infinity) => {
      while (!stopped && planets[n].ready && !planets[n].baked && performance.now() < until) {
        planets[n].bake(renderer);
        mark();
        await settled();
      }
    };
    await prepared;
    for (const n of urgent) await paint(n);
    // Máy khoẻ thì làm luôn phần còn lại sau logo, vào trang là không còn việc nặng nào
    for (const part of later) {
      if (stopped || performance.now() > CURTAIN) break;
      await renderer.compileAsync(part, camera, scene);
      preload(part);
      mark();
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
    // Phần còn lại làm lần lượt ở nền, sau khi màn mở đầu đã xong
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
