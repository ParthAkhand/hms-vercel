// The travel scene: one road, seven travellers, a real photograph behind each. Scroll progress 0..1 is the
// journey from the first sign to the last. Everything is a pure function of progress (plus a clock
// for idle loops), so scrubbing back and forth is exact.
import * as THREE from "three";
import type { MotionValue } from "framer-motion";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { COLORS as C } from "@/content/theme";
import { HOLD, LEGS, legFor, type Leg } from "./legs";
import { createBackdrops } from "./backdrops";
import { createRoad } from "./road";
import { createJourney } from "./journey";
import { loadTransform, loadVehicles } from "./vehicles";

type Sign = { label: string };
type Args = { mount: HTMLElement; frame: HTMLElement; signs: Sign[]; progress: MotionValue<number>; onLost: () => void };

const SPACING = 22; // world units between signs
const ALT = [0, 0, 0, 0, 0, 3.2, 8.5]; // flight height per leg
const FOV = 34;
const LIGHT = [1, 1, 1, 0.75, 1, 1.8, 0.65]; // how brightly each leg's photo lights its traveller
const SPAN = 0.45; // share of the segment before the new traveller's sign that any change takes, so each holds equally long
// Old, new, file. Walker to bicycle has none: the walker gets on (journey.ts).
const CHANGES: [Leg, Leg, string][] = [
  ["bicycle", "motorbike", "bicycle_motorbike"],
  ["motorbike", "car", "bike_car"],
  ["car", "bus", "car_bus"],
  ["bus", "helicopter", "bus_helicopter"],
  ["helicopter", "plane", "helicopter_plane"],
];
// Take-off during the hold at the end: how far the plane goes (world units), and its extra nose-up angle.
const TAKEOFF = { x: 16, y: 4, z: -50, pitch: 0.3 };
const PITCH = (l: number) => (LEGS[l] === "helicopter" ? 0.1 : 0); // nose-up angle each is shown at

const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (t: number) => t * t * (3 - 2 * t);
const back = (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2); // easeOutBack
const mix = THREE.MathUtils.lerp;

function signTexture(label: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = C.raised;
  x.fillRect(0, 0, 256, 128);
  x.strokeStyle = C.accent;
  x.lineWidth = 8;
  x.strokeRect(4, 4, 248, 120);
  x.fillStyle = C.accent;
  x.font = "700 64px ui-monospace, Menlo, Consolas, monospace";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(label, 128, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function createScene({ mount, frame, signs, progress, onLost }: Args): Promise<() => void> {
  const n = signs.length;
  const legOf = signs.map((_, i) => legFor(i, n));
  const last = Math.max(1, n - 1);
  const length = last * SPACING;

  // The canvas is see-through: the photographs sit behind it as ordinary images.
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  const coarse = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);

  // Light: the sky HDRI fills, one sun casts the shadows.
  const sun = new THREE.DirectionalLight("#FFE2B0", 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.03;
  sun.shadow.camera.far = 70;
  scene.add(sun, sun.target);

  // Signs, one per milestone, on the far kerb.
  const signMats: THREE.Material[] = [];
  const signGroup = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: "#6E8A7B", roughness: 0.8 });
  signs.forEach((s, i) => {
    const g = new THREE.Group();
    g.position.set(i * SPACING, 0, -2.4);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), postMat);
    post.position.y = 0.9; // stops at the board's lower edge
    const tex = signTexture(s.label);
    const face = new THREE.MeshBasicMaterial({ map: tex, fog: false });
    post.castShadow = true;
    signMats.push(face);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.06), face);
    board.position.y = 2.2;
    g.add(post, board);
    signGroup.add(g);
  });

  // Travellers, the road, and the sky that lights them.
  const [vehicles, env, road] = await Promise.all([
    loadVehicles(),
    new HDRLoader().loadAsync("/models/sky.hdr"),
    createRoad(length),
  ]);
  env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env;
  road.group.add(signGroup);
  scene.add(road.group);
  const first = LEGS.map((_, l) => legOf.indexOf(l));
  const lastIdx = LEGS.map((_, l) => legOf.lastIndexOf(l));
  // The changes this set of signs actually makes. Each file is fetched as its leg comes near;
  // until it arrives (or if it fails) that pair shrinks and grows instead.
  const changes = CHANGES.map(([from, to, file]) => {
    const a = LEGS.indexOf(from), b = LEGS.indexOf(to), at = first[b];
    return { a, b, at, file, asked: false, model: null as Awaited<ReturnType<typeof loadTransform>> | null };
  }).filter((c) => c.at > 0 && legOf[c.at - 1] === c.a);
  const fetchChange = (c: (typeof changes)[number]) => {
    c.asked = true;
    loadTransform(c.file).then((t) => {
      t.group.visible = false;
      t.group.traverse((o) => {
        o.castShadow = true;
      });
      scene.add(t.group);
      c.model = t;
    }, () => {});
  };
  // The person who walks, then rides the bicycle and the motorbike.
  const [walker, bicycle, motorbike, car] = LEGS.map((_, l) => first[l]);
  const journey = bicycle > 0 && motorbike > bicycle && car > motorbike
    ? createJourney({ bicycle, motorbike, car, spacing: SPACING, span: SPAN })
    : null;
  for (const v of vehicles) {
    v.group.visible = false;
    v.group.traverse((o) => {
      o.castShadow = true;
    });
    scene.add(v.group);
  }

  // Added after loading, so a failed load leaves nothing behind.
  const backdrops = createBackdrops(mount);
  mount.appendChild(renderer.domElement);

  const cam = { d: vehicles[0].size, theta: 0 };
  const look = new THREE.Vector3();
  let width = 1, height = 1;
  const layout = () => {
    width = Math.max(1, frame.clientWidth);
    height = Math.max(1, frame.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.cssText = "position:relative;width:100%;height:100%;display:block";
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const edge = new THREE.Vector3();
  let clock = 0, prev = 0;
  const draw = (now: number) => {
    const dt = Math.min((now - (prev || now)) / 1000, 0.1);
    prev = now;
    clock += dt;
    const p = clamp(progress.get());
    const u = clamp(p / HOLD) * last; // continuous sign index
    const k = Math.min(n - 1, Math.floor(u + 1e-6));
    const frac = u - k;
    const ride = journey?.(u);
    const x = ride ? ride.x : u * SPACING;

    // Which traveller is shown, and how big, as it shrinks into the next sign or grows out of the last.
    const leg = legOf[k];
    let pitchBase = 0;
    vehicles.forEach((v, l) => {
      const f = first[l], e = lastIdx[l];
      if (f < 0) return;
      // A vehicle that is transformed into must stay hidden until its own sign.
      const made = changes.some((c) => c.model && c.b === l);
      const grow = f === 0 || (journey && l === 1) ? 1 : made ? Number(u >= f - 1e-6) : clamp((u - (f - SPAN / 2)) / (SPAN / 2));
      const shrink = e === n - 1 || changes.some((c) => c.model && c.a === l) ? 0 : clamp((u - (e + 1 - SPAN)) / (SPAN / 2));
      const s = (f === 0 ? 1 : back(grow)) * (1 - smooth(shrink));
      v.group.visible = s > 0.01;
      v.group.scale.setScalar(Math.max(s, 0.001));
    });

    // A transformation replaces the shrink and grow between two travellers, ending on the new one's sign.
    let active: (typeof changes)[number] | undefined;
    let m = 0;
    for (const c of changes) {
      if (!c.asked && u > c.at - 2) fetchChange(c);
      if (!c.model) continue;
      const t = clamp(((u - (c.at - SPAN)) / SPAN) * 1.00001); // the factor stops rounding from leaving the last frame just short of 1
      c.model.group.visible = t > 0 && t < 1;
      if (t === 1) vehicles[c.a].group.visible = false;
      else if (t > 0) {
        active = c;
        m = t;
        vehicles[c.a].group.visible = vehicles[c.b].group.visible = false;
        c.model.set(t);
      }
    }

    // Height: each flying leg climbs to its level after its sign.
    const here = ALT[leg];
    const before = k > 0 && legOf[k - 1] !== leg ? ALT[legOf[k - 1]] : here;
    const climb = smooth(clamp(frac / 0.7));
    const lift = mix(before, here, climb);
    if (before !== here && frac < 0.7) pitchBase = 0.22 * Math.sin(Math.PI * clamp(frac / 0.7));
    if (leg === 6) pitchBase += 0.1 * clamp((lift - 3) / 5);

    // The hold at the end: the plane flies off, nose up, while the camera stays where it was.
    const fly = smooth(clamp((p - HOLD) / (1 - HOLD)));
    const bob = leg === 6 ? 0.12 * Math.sin(clock * 1.3) : 0;
    vehicles.forEach((v, l) => {
      if (!v.group.visible) return;
      const off = l === 6 ? fly : 0;
      v.group.position.set(x + off * TAKEOFF.x, lift + off * TAKEOFF.y + (l === 6 ? bob : 0), off * TAKEOFF.z);
      v.update(x + off * TAKEOFF.x, clock, l === 6 ? pitchBase + off * TAKEOFF.pitch : l === 5 ? 0.05 : 0);
    });
    if (ride) {
      // The bicycle waits where it is mounted; its wheels and crank only turn once it is ridden.
      const bike = vehicles[1];
      if (u < bicycle + 1) {
        bike.group.position.x = ride.bikeX;
        bike.update(ride.rolled, clock, 0, ride.crank);
      }
      const rider = vehicles[walker];
      rider.group.visible = ride.visible;
      rider.group.scale.setScalar(1);
      rider.group.position.set(ride.riderX, ride.riderY, ride.riderZ);
      rider.pose!(ride.clip, ride.f);
    }
    if (active) {
      const g = active.model!.group;
      g.position.set(x, lift, 0);
      g.rotation.z = mix(PITCH(active.a), PITCH(active.b), smooth(m));
    }
    const show = vehicles[leg];

    // Camera: side-on, swinging behind the plane as it climbs away.
    const pf = first[6], pl = lastIdx[6];
    const swing = pf < 0 ? 0 : smooth(clamp((u - pf) / Math.max(1, pl - pf)));
    // The framing follows the new traveller as it takes shape, so it is never cut off.
    const size = active ? mix(vehicles[active.a].size, vehicles[active.b].size, smooth(m)) : show.size;
    const hfit = (2.6 * size) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.aspect);
    const vfit = (1.9 * size) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const d = Math.max(hfit, vfit, 5);
    const ease = 1 - Math.exp(-dt * 3.5);
    cam.d += (d - cam.d) * ease;
    cam.theta += (swing * 0.5 - cam.theta) * ease;
    // Half the visible height at the vehicle: the ground sits 72% down the screen, clear of the text card.
    const h = cam.d * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // Centred on the vehicle; in the air it also sits higher, clear of the text card.
    look.set(x - size * 0.05, lift + (0.44 - 0.08 * clamp(lift / 3)) * h, 0);
    camera.position.set(look.x - cam.d * Math.sin(cam.theta), look.y + cam.d * (0.05 + 0.15 * swing), cam.d * Math.cos(cam.theta));
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // The road drops away on take-off; on the ground, the photo ends where the road begins.
    const air = clamp(lift / 3);
    road.fade(1 - air);
    edge.set(look.x, 0, road.farEdge).project(camera);
    const ground = clamp((1 - edge.y) / 2, 0.3, 1);

    // Each photo fades in over the one before it, and drifts as its leg goes by.
    let light = LIGHT[0];
    LEGS.forEach((_, l) => {
      const f = first[l];
      if (f < 0) return;
      // The last leg starts its fade earlier: it must be complete when the journey ends, not just past it.
      const on = f === 0 ? 1 : smooth(clamp((u - f + (l === LEGS.length - 1 ? 0.5 : 0.2)) / 0.35));
      light = mix(light, LIGHT[l], on);
      const local = clamp((u - f + 0.5) / (lastIdx[l] - f + 1));
      backdrops.set(l, on, 3 - 6 * local, mix(ground, 1, air));
    });

    // The shadow map covers only what is around the traveller.
    sun.position.set(x - 10, 18, 14);
    sun.target.position.set(x, 0, 0);
    const box = sun.shadow.camera;
    box.right = box.top = size * 1.2;
    box.left = box.bottom = -box.right;
    box.updateProjectionMatrix();

    scene.environmentIntensity = light;
    sun.intensity = 2.4 * light;
    renderer.render(scene, camera);
  };

  let raf = 0;
  const loop = (now: number) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    prev = 0;
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
  });
  const ro = new ResizeObserver(layout);
  layout();
  io.observe(frame);
  ro.observe(frame);
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", onLost);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.InstancedMesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
        m.dispose();
      }
    });
    signMats.forEach((m) => (m as THREE.MeshBasicMaterial).map?.dispose());
    road.dispose();
    backdrops.dispose();
    env.dispose();
    sun.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
