// The road the travellers use: asphalt with worn markings, wheel tracks and repairs, then a concrete kerb that meets the photo.
import * as THREE from "three";

const FAR = -3; // the road's far edge, where the photograph takes over
const NEAR = 40;
const TILE = 4; // metres covered by one asphalt texture

const NOISE = `
varying vec3 vRoad;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

// Paints detail in world space, so it never repeats the way a tiled texture does.
function weather(material: THREE.MeshStandardMaterial, key: string, colour: string, rough = "") {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec3 vRoad;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 road = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      road = instanceMatrix * road;
      #endif
      vRoad = (modelMatrix * road).xyz;`,
    );
    shader.fragmentShader = NOISE + "\n" + shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\n${colour}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${rough}`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

// Lanes are 4.4 m wide, with their centres at z = -0.3, 4.1 and 8.5.
const SURFACE = `
vec2 p = vRoad.xz;
float aa = fwidth(p.y) + 0.001, ax = fwidth(p.x) + 0.001;
float lane = mod(p.y + 2.5, 4.4) - 2.2;
float off = (abs(lane) - 0.8) / 0.28;
float track = exp(-off * off) * (0.7 + 0.3 * noise(p * 0.5));
float drip = exp(-lane * lane / 0.05) * noise(p * vec2(0.6, 4.0));
diffuseColor.rgb *= 0.8 + 0.3 * noise(p * 0.17) + 0.12 * noise(p * 1.3);
diffuseColor.rgb *= 1.0 - 0.22 * track - 0.18 * drip;
float cell = floor(p.x / 13.0);
vec2 patchAt = vec2((cell + 0.2 + 0.6 * hash(vec2(cell, 1.0))) * 13.0, -1.0 + 7.0 * hash(vec2(cell, 2.0)));
vec2 q = abs(p - patchAt) - vec2(1.2 + hash(vec2(cell, 3.0)), 0.7);
float repair = step(0.55, hash(vec2(cell, 4.0))) * (1.0 - smoothstep(0.0, aa * 2.0, max(q.x, q.y)));
diffuseColor.rgb *= 1.0 - 0.25 * repair;
float wander = noise(p * 0.8) * 0.6 + noise(p * 3.1) * 0.12;
float crack = (1.0 - smoothstep(0.004, 0.004 + aa, abs(noise(p * 0.45 + wander) - 0.5))) * smoothstep(0.55, 0.75, noise(p * 0.11 + 7.0));
diffuseColor.rgb *= 1.0 - 0.6 * crack;
float dust = smoothstep(-2.0, -2.9, p.y) * (0.4 + 0.6 * noise(p * vec2(1.5, 6.0)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.15, 0.09), dust * 0.75);
float dash = smoothstep(-ax, ax, 1.5 - abs(mod(p.x, 5.0) - 2.5));
float white = dash * max(1.0 - smoothstep(0.07 - aa, 0.07 + aa, abs(p.y - 1.9)), 1.0 - smoothstep(0.07 - aa, 0.07 + aa, abs(p.y - 6.3)));
float edge = 1.0 - smoothstep(0.05 - aa, 0.05 + aa, abs(p.y + 2.45));
float wear = smoothstep(0.2, 0.55, noise(p * 9.0) * 0.6 + noise(p * 41.0) * 0.4);
float paint = max(white, edge * 0.6) * mix(0.45, 0.95, wear);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.53), paint);
diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(-2.65, -2.86, p.y); // shade where the road meets the kerb
`;

// Kerb stones: blotches, and grime splashed up from the road.
const GRIME = `
diffuseColor.rgb *= 0.75 + 0.35 * noise(vRoad.xy * 7.0) + 0.15 * noise(vRoad.xz * 31.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.09, 0.06), (1.0 - smoothstep(0.0, 0.14, vRoad.y)) * 0.6 * noise(vRoad.xy * 3.0));
`;

/** A cross-section of [z, y] points, run along the road. */
function extrude(points: [number, number][], length: number) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-length / 2, 0, 0);
}

export async function createRoad(length: number) {
  const loader = new THREE.TextureLoader();
  const textures = await Promise.all(["asphalt_diff", "asphalt_nor_gl", "asphalt_rough", "concrete_diff"].map((n) => loader.loadAsync(`/models/${n}.jpg`)));
  const span = length + 400;
  for (const t of textures) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 16;
  }
  const [map, normalMap, roughnessMap, concrete] = textures;
  for (const t of [map, normalMap, roughnessMap]) t.repeat.set(span / TILE, (NEAR - FAR) / TILE);
  map.colorSpace = concrete.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  const add = <T extends THREE.Mesh>(mesh: T, y: number, z: number) => {
    (mesh.material as THREE.Material).transparent = true; // the whole road fades out on take-off
    mesh.position.set(length / 2, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const asphalt = weather(
    new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap }),
    "asphalt",
    SURFACE,
    "roughnessFactor = clamp(roughnessFactor - 0.2 * track - 0.15 * drip - 0.25 * paint, 0.3, 1.0);",
  );
  add(new THREE.Mesh(new THREE.PlaneGeometry(span, NEAR - FAR), asphalt), 0, (NEAR + FAR) / 2).rotation.x = -Math.PI / 2;

  // Weathered concrete kerb stones with a chamfered road edge, each set a little unevenly.
  const stones = Math.ceil(span);
  const concreteMat = weather(new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.9 }), "kerb", GRIME);
  concreteMat.color.set("#FFF3DC").multiplyScalar(2.6); // the photo is of dark concrete
  const shape = extrude([[-0.15, 0], [0.15, 0], [0.15, 0.1], [0.11, 0.14], [-0.15, 0.14]], 0.985);
  const kerb = add(new THREE.InstancedMesh(shape, concreteMat, stones), 0, FAR);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  for (let i = 0; i < stones; i++) {
    const r = (i * 0.618) % 1, q = (i * 0.755) % 1; // cheap repeatable scatter
    kerb.setMatrixAt(i, m.makeRotationZ((r - 0.5) * 0.012).setPosition(-200 - length / 2 + i, (q - 0.5) * 0.014, (r - 0.5) * 0.02));
    kerb.setColorAt(i, colour.setScalar(0.8 + 0.3 * q));
  }

  return {
    group,
    farEdge: FAR,
    fade(opacity: number) {
      group.visible = opacity > 0.01;
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) m.opacity = opacity;
      });
    },
    dispose() {
      for (const t of textures) t.dispose();
    },
  };
}
