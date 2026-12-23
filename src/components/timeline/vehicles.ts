// The seven travellers, loaded from public/models/*.glb (sources and licences: public/models/LICENSES.md).
// Each faces +x and stands on y = 0, in world units. models-src/prep.py names the parts that move:
// wheel_* spin with the distance travelled, as does the bicycle's crank (its pedals stay level),
// rotor_* spin on the helicopter, and the walker plays its own Walk clip scrubbed by distance, so scrolling back runs everything in reverse.
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { LEGS, type Leg } from "./legs";

export type Vehicle = {
  group: THREE.Group;
  /** Length in world units; the camera frames it. */
  size: number;
  /** dist: distance travelled; t: seconds; pitch: nose-up radians while climbing; crank: the bicycle's, if not dist. */
  update: (dist: number, t: number, pitch: number, crank?: number) => void;
  /** Walker only: hold one of its clips (blender/rider.py) at fraction f. */
  pose?: (clip: Clip, f: number) => void;
};

export type Clip = "Walk" | "Mount" | "Pedal" | "Shift" | "Board";

const SIZE: Record<Leg, number> = { walker: 2, bicycle: 1.9, motorbike: 2.3, car: 4.9, bus: 15, helicopter: 11, plane: 17 };
export const STRIDE = 1.75; // world units per walk cycle, measured from the clip so the feet do not slide
// The Blender-built models are Draco-compressed; the decoder in public/draco/ is three's own copy, fetched only when needed.
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("/draco/"));

const parts = (root: THREE.Object3D, prefix: string) => {
  const out: THREE.Object3D[] = [];
  // A part with several materials loads as a group of meshes that repeat its name: move only the group.
  root.traverse((o) => o.name.startsWith(prefix) && !o.parent?.name.startsWith(prefix) && out.push(o));
  return out;
};

async function load(leg: Leg): Promise<Vehicle> {
  const gltf = await loader.loadAsync(`/models/${leg}.glb`);
  const group = new THREE.Group();
  group.add(gltf.scene);
  const size = SIZE[leg];

  if (leg === "walker") {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const actions = new Map(gltf.animations.map((a) => [a.name, mixer.clipAction(a).play()]));
    const pose = (name: Clip, f: number) => {
      for (const [n, a] of actions) {
        a.paused = true;
        a.enabled = n === name;
        if (a.enabled) a.time = Math.min(Math.max(f, 0), 0.999) * a.getClip().duration; // at 1 a clip wraps round
      }
      mixer.update(0);
    };
    return { group, size, pose, update: (dist) => pose("Walk", (((dist / STRIDE) % 1) + 1) % 1) };
  }

  const wheels = parts(gltf.scene, "wheel_").map((node) => {
    const r = new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3()).y / 2;
    return { node, r };
  });
  const rotors = parts(gltf.scene, "rotor_");
  const cranks = parts(gltf.scene, "crank");
  const pedals = parts(gltf.scene, "pedal_");
  return {
    group,
    size,
    update(dist, t, pitch, crank = dist) {
      for (const w of wheels) w.node.rotation.z = -dist / w.r;
      for (const c of cranks) c.rotation.z = -crank / 0.9; // about 2.6 wheel turns per turn of the pedals
      for (const p of pedals) p.rotation.z = crank / 0.9;
      // The tail rotor spins on its side-to-side axle, the main rotor on the mast.
      for (const r of rotors) r.rotation[r.name === "rotor_tail" ? "z" : "y"] = -dist * 2.6;
      gltf.scene.rotation.z = pitch + (leg === "helicopter" ? 0.05 : 0);
      if (leg === "bus" || leg === "car") group.position.y = Math.sin(t * 9) * 0.006;
    },
  };
}

export const loadVehicles = () => Promise.all(LEGS.map(load));

/** One traveller turning into the next (blender/transform*.py). set(0) is the old one, set(1) the new. */
export async function loadTransform(name: string) {
  const gltf = await loader.loadAsync(`/models/transform_${name}.glb`);
  // Blender writes one clip per part; play them as one.
  const clip = new THREE.AnimationClip("transform", -1, gltf.animations.flatMap((a) => a.tracks));
  const mixer = new THREE.AnimationMixer(gltf.scene);
  mixer.clipAction(clip).play();
  return {
    group: gltf.scene,
    set(p: number) {
      mixer.setTime(Math.min(p, 0.999) * clip.duration); // at the very end the clip would wrap round
    },
  };
}
