// The hero scene: the logo (extruded from the brand SVG) spins, then its shield reshapes into India.
// World units are CSS pixels at z = 0, so layout is plain arithmetic.
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import type { MotionValue } from "framer-motion";
import outline from "@/content/india-outline.json";
import { COLORS as C } from "@/content/theme";
import { resample, stroke } from "@/lib/outline";
import { D, MAP, R } from "./netdesign";
import { CITY_POINTS, MAP_ASPECT, project } from "./project";
import { beatAt, SIDES, T3 } from "./timeline";

const N = 720; // points on the morphing outline
const TILT = 0.3; // final backward lean of the map, radians
const FOV = 30;
const CURVE = 64; // segments per SVG curve

const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const range = (p: number, [a, b]: readonly [number, number]) => clamp((p - a) / (b - a));
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = THREE.MathUtils.lerp;
const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

const flat = (color: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide });
/** [front, sides]: the sides are a darker shade of the face, which reads as depth without lights. */
const solid = (color: THREE.ColorRepresentation) => {
  const side = flat(color);
  side.color.multiplyScalar(0.6);
  return [flat(color), side];
};

/** Logo space (SVG, y down) to shield-centred, y up. */
const local = (p: THREE.Vector2) => v2(p.x - 50, 60 - p.y);

type Style = { style: { fill: string; stroke: string } };

function buildLogo(svg: string) {
  // Path order in logo-horizontal-dark.svg: wings, gold quarters, green quarters, monogram x2, rim, wordmark.
  const paths = new SVGLoader().parse(svg).paths.slice(0, 6);
  if (paths.length < 6) throw new Error("logo svg changed");
  const materials: THREE.MeshBasicMaterial[] = [];
  const sheen = { value: -1000 };
  const edges: THREE.LineBasicMaterial[] = [];
  const face = new THREE.Group();
  const wings = new THREE.Group();
  const extrude = (i: number, z: number, depth: number, parent: THREE.Group) => {
    const mat = solid((paths[i].userData as Style).style.fill);
    materials.push(...mat);
    for (const s of paths[i].toShapes()) {
      const shape = new THREE.Shape(s.getPoints(CURVE).map(local));
      shape.holes = s.holes.map((h) => new THREE.Path(h.getPoints(CURVE).map(local)));
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), mat);
      mesh.position.z = z;
      // A fine light edge keeps each part distinct from the dark ground when they separate.
      const edgeMat = new THREE.LineBasicMaterial({ color: "#F3F1EC", transparent: true });
      edges.push(edgeMat);
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), edgeMat));
      parent.add(mesh);
    }
  };
  extrude(0, 0, 3, wings);
  extrude(1, 0, 8, face);
  extrude(2, 0, 8, face);
  extrude(3, 8, 1.6, face);
  extrude(4, 8, 1.6, face);
  // Quarters drift apart and the monogram lifts off while the mark spins.
  face.children.forEach((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry.computeBoundingBox();
    const c = mesh.geometry.boundingBox!.getCenter(new THREE.Vector3());
    mesh.userData = { z: mesh.position.z, lift: mesh.position.z ? 14 : 0, dx: Math.sign(c.x) * 2.5, dy: Math.sign(c.y) * 2.5 };
  });
  // Each wing blade flaps from where it meets the shield.
  wings.children.forEach((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox!;
    const side = box.min.x + box.max.x < 0 ? -1 : 1;
    const x = side * 58;
    const y = (box.min.y + box.max.y) / 2;
    mesh.geometry.translate(-x, -y, 0);
    (mesh.children[0] as THREE.LineSegments).geometry.translate(-x, -y, 0);
    mesh.position.set(x, y, 0);
    mesh.userData = { side, order: Math.round((50 - y) / 14) };
  });
  const silhouette = paths[5].subPaths[0].getPoints(CURVE).map(local);
  const rimMat = flat((paths[5].userData as Style).style.stroke);
  materials.push(rimMat);
  const rim = new THREE.Mesh(stroke(silhouette, 4), rimMat);
  rim.position.z = 10;
  rim.userData = { z: 10, lift: 22, dx: 0, dy: 0 };
  face.add(rim);

  // A band of light that sweeps across the mark.
  for (const m of materials) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uSheen = sheen;
      shader.vertexShader = "varying vec2 vAt;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xy;");
      shader.fragmentShader =
        "uniform float uSheen;\nvarying vec2 vAt;\n" +
        shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb += 0.16 * exp(-pow((vAt.x + vAt.y * 0.6 - uSheen) / 46.0, 2.0));");
    };
  }

  // Two faces back to back, so the monogram reads correctly on both sides of the spin.
  const logo = new THREE.Group();
  for (const part of [face, wings]) {
    const back = part.clone();
    back.rotation.y = Math.PI;
    logo.add(part, back);
  }
  const [faceA, faceB, wingsA, wingsB] = logo.children;
  return { logo, faces: [faceA, faceB], wings: [wingsA, wingsB], materials, edges, silhouette, sheen };
}

/** Damped spring, stepped in small slices so it behaves the same at any frame rate. */
function spring(stiffness: number, damping: number) {
  const s = {
    value: 0,
    velocity: 0,
    set(v: number) {
      s.value = v;
      s.velocity = 0;
    },
    step(target: number, dt: number) {
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        s.velocity += ((target - s.value) * stiffness - s.velocity * damping) * h;
        s.value += s.velocity * h;
      }
      return s.value;
    },
  };
  return s;
}

/** Renders the scene to a texture and smears it sideways: the motion blur while the logo travels. */
function motionBlur(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: target.texture }, blur: { value: 0 } },
    blending: THREE.NoBlending,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D map;
      uniform float blur;
      varying vec2 vUv;
      void main() {
        vec4 sum = vec4(0.0);
        float total = 0.0;
        for (int i = 0; i < 40; i++) {
          float f = float(i) / 39.0;
          float weight = 1.0 - 0.8 * f;
          sum += texture2D(map, vUv + vec2(blur * f, 0.0)) * weight;
          total += weight;
        }
        sum /= total;
        gl_FragColor = vec4(sum.rgb / max(sum.a, 0.0001), sum.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2();
  return {
    resize() {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
    },
    /** `amount` is the smear length as a fraction of the width; 0 draws straight to the screen, fully sharp. */
    render(scene: THREE.Scene, camera: THREE.Camera, amount: number) {
      if (!amount) return renderer.render(scene, camera);
      material.uniforms.blur.value = amount;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quad, ortho);
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

type Args = {
  frame: HTMLElement;
  mount: HTMLElement;
  labels: HTMLElement;
  progress: MotionValue<number>;
  onLost: () => void;
};

export async function createScene({ frame, mount, labels, progress, onLost }: Args): Promise<() => void> {
  const res = await fetch("/brand/logo-horizontal-dark.svg");
  if (!res.ok) throw new Error("logo svg missing");
  const { logo, faces, wings, materials: logoMats, edges: logoEdges, silhouette, sheen } = buildLogo(await res.text());

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const coarse = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  mount.appendChild(renderer.domElement);
  const blur = motionBlur(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 100, 20000);
  logo.rotation.order = "ZXY"; // y innermost, so a half turn looks the same with any lean or tilt
  scene.add(logo);

  // Soft emerald light behind the mark, so its dark green parts stay visible.
  const paint = document.createElement("canvas");
  paint.width = paint.height = 256;
  const ctx = paint.getContext("2d")!;
  const fadeOut = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  fadeOut.addColorStop(0, C["glow-a"] + "99");
  fadeOut.addColorStop(1, C["glow-a"] + "00");
  ctx.fillStyle = fadeOut;
  ctx.fillRect(0, 0, 256, 256);
  const glowMap = new THREE.CanvasTexture(paint);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false }));
  scene.add(glow);

  // Orbit rings around the spinning mark.
  const rings = [C["glow-a"], C.accent].map((color, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0035, 8, 160, Math.PI * 1.6), flat(color));
    ring.rotation.set(Math.PI / 2 - (i ? -0.32 : 0.32), i ? 0.35 : -0.35, 0);
    scene.add(ring);
    return ring;
  });

  // India: verified outline, in units of the map box height, centred, y up.
  const mapRings = (outline.rings as number[][][]).map((r) =>
    r.map(([lon, lat]) => {
      const p = project(lon, lat);
      return v2((p.u - 0.5) * MAP_ASPECT, 0.5 - p.v);
    }),
  );
  const main = mapRings.reduce((a, b) => (b.length > a.length ? b : a));
  const from = resample(silhouette, v2(0, 60), N);
  const to = resample(main, main.reduce((a, b) => (b.y > a.y ? b : a)), N);

  // The morphing body: shield at t = 0, India at t = 1.
  const morph = new THREE.Group();
  const bodyMat = solid(C.raised2);
  const edgeMat = flat(C["p-a"]);
  const body = new THREE.Mesh(new THREE.BufferGeometry(), bodyMat);
  const edge = new THREE.Mesh(new THREE.BufferGeometry(), edgeMat);
  morph.add(body, edge);
  scene.add(morph);

  // The exact map takes over when the morph ends: every ring of the approved border, plus the city pins.
  const map = new THREE.Group();
  const land = new THREE.Group();
  const landMat = solid(C.raised2);
  const lineMat = flat(C["p-a"]);
  for (const ring of mapRings) {
    land.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(ring), { depth: 1, bevelEnabled: false }), landMat));
    const line = new THREE.Mesh(stroke(ring, 0.0028), lineMat);
    line.position.z = 1.05;
    land.add(line);
  }
  const pinGeo = new THREE.SphereGeometry(1, 20, 14);
  const haloGeo = new THREE.RingGeometry(1.7, 2.1, 32);
  const pins = CITY_POINTS.map(() => {
    const pin = new THREE.Group();
    pin.add(new THREE.Mesh(pinGeo, flat(C["p-hot"])), new THREE.Mesh(haloGeo, flat(C["p-ring"])));
    return pin;
  });
  map.add(land, ...pins);
  scene.add(map);

  const start = new THREE.Color("#16422F");
  const end = new THREE.Color(C.raised2);
  const edgeStart = new THREE.Color("#F3F1EC");
  const edgeEnd = new THREE.Color(C["p-a"]);

  // Layout in px, origin at the centre of the frame.
  let w = 0, h = 0, wide = false, built = -1;
  const L = { intro: [0, 0, 1], spin: [0, 0, 1], map: [0, 0], mapH: 1, depth: 18 }; // spin x = travel distance
  const layout = () => {
    w = frame.clientWidth;
    h = frame.clientHeight;
    wide = matchMedia("(min-width: 1024px)").matches;
    renderer.setSize(w, h);
    blur.resize();
    camera.aspect = w / h;
    camera.position.z = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const LW = 244; // logo width in SVG units, wing tip to wing tip
    if (wide) {
      L.intro = [w * 0.22, 0, Math.min(w * 0.46, 560) / LW];
      L.spin = [w * 0.24, 0, Math.min(w * 0.38, 500, h * 1.1) / LW];
      // The network map (NetworkMap.tsx) fills 96% of the frame at its design aspect; the land sits where the design puts it.
      const k = Math.min(w * 0.96, h * 0.96 * R) / D.w;
      L.mapH = MAP.h * k;
      L.map = [(MAP.x + MAP.w / 2 - (D.x + D.w / 2)) * k, -(MAP.y + MAP.h / 2 - (D.y + D.h / 2)) * k];
    } else {
      // Narrow: the text sits at the bottom, the graphic gets what is above it.
      const top = (sel: string) => frame.querySelector<HTMLElement>(sel)?.offsetTop ?? h * 0.55;
      const s1 = top(".hero-s1"), s2 = top(".hero-s2");
      L.intro = [0, h / 2 - s1 / 2, Math.min(w * 0.88, s1 * 1.5) / LW];
      L.spin = [w * 0.13, h * 0.22, Math.min(w * 0.66, h * 0.55) / LW];
      L.mapH = Math.min(s2 * 0.92, (w * 0.92) / MAP_ASPECT);
      L.map = [0, h / 2 - s2 / 2];
    }

    // Final map placement. Desktop: flat, and the SVG map draws the outline and city dots over it. Narrow: leaning, with 3D pins.
    L.depth = wide ? 2 : 18;
    lineMat.visible = !wide;
    pins.forEach((pin) => (pin.visible = !wide));
    map.position.set(L.map[0], L.map[1], 0);
    map.rotation.x = wide ? 0 : -TILT;
    land.scale.set(L.mapH, L.mapH, L.depth);
    CITY_POINTS.forEach((c, i) => {
      pins[i].position.set((c.u - 0.5) * MAP_ASPECT * L.mapH, (0.5 - c.v) * L.mapH, L.depth + 3);
    });
    built = -1;
  };

  const shape = (t: number, s: number) => {
    const k = smooth(t);
    morph.rotation.x = wide ? 0 : -TILT * k;
    const depth = mix(14 * s, L.depth, k);
    body.position.z = mix(-depth / 2, 0, k);
    body.scale.z = depth;
    edge.position.z = body.position.z + depth + 0.5;
    const pts = from.map((a, i) => v2(mix(a.x * s, to[i].x * L.mapH, k), mix(a.y * s, to[i].y * L.mapH, k)));
    body.geometry.dispose();
    body.geometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 1, bevelEnabled: false });
    edge.geometry.dispose();
    edge.geometry = stroke(pts, mix(4 * s, 1.6, k));
    bodyMat[0].color.lerpColors(start, end, k);
    bodyMat[1].color.copy(bodyMat[0].color).multiplyScalar(0.45);
    edgeMat.color.lerpColors(edgeStart, edgeEnd, k);
  };

  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = e.clientY / innerHeight - 0.5;
  };

  // Travel is a little springy, the spin settles without overshoot.
  const move = { x: spring(14, 7.2), y: spring(14, 7.5), s: spring(14, 7.5) };
  const turn = spring(8, 5.7);
  let born = 0, last = 0, t = 0, open = 0, mapOn = false;
  const draw = (now: number) => {
    const first = !born;
    born ||= now;
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    const intro = 1 - Math.pow(1 - clamp((now - born) / 1800), 3); // fade and spin in on load
    const p = progress.get();
    const beat = beatAt(p);

    // Where the logo belongs in this beat.
    let [x, y, s] = L.intro;
    if (beat >= 0 && beat < 3) [x, y, s] = [(SIDES[beat] === "right" ? -1 : 1) * L.spin[0], L.spin[1], L.spin[2]];
    if (beat === 3) [x, y, s] = [L.map[0], L.map[1], L.spin[2]];
    const angle = (beat + 1) * Math.PI; // half a turn per change: both faces are identical, so it lands face-on
    if (first) {
      t = range(p, T3.morph);
      move.x.set(x);
      move.y.set(y);
      move.s.set(s);
      turn.set(angle - Math.PI);
    }
    x = move.x.step(x, dt);
    y = move.y.step(y, dt);
    s = move.s.step(s, dt);
    turn.step(angle, dt);

    const wanted = range(p, T3.morph);
    t = Math.abs(wanted - t) < 0.002 ? wanted : mix(t, wanted, 1 - Math.exp(-dt * 9));
    look.x += (pointer.x - look.x) * (1 - Math.exp(-dt * 6));
    look.y += (pointer.y - look.y) * (1 - Math.exp(-dt * 6));

    // Face-on and still once the morph begins.
    const calm = 1 - range(t, [0, 0.12]);
    const spin = (turn.value - angle + Math.sin(now / 2000) * 0.14 + look.x * 0.4) * calm;
    const lean = THREE.MathUtils.clamp(-move.x.velocity / 16000, -0.06, 0.06);
    const size = s * mix(0.82, 1, intro);
    const float = Math.sin(now / 900) * 5 * calm;

    logo.position.set(x, y + float, 0);
    logo.scale.setScalar(size);
    logo.rotation.set((Math.sin(now / 2100) * 0.08 + look.y * 0.25) * calm, spin, lean * calm);

    // The faster it turns, the further the layers open.
    const busy = clamp(Math.abs(turn.velocity) / 3.5);
    open += (busy - open) * (1 - Math.exp(-dt * 7));
    const spread = (open * 0.8 + 0.04 * (1 + Math.sin(now / 900))) * calm;
    for (const face of faces)
      for (const part of face.children) {
        const u = part.userData as { z: number; lift: number; dx: number; dy: number };
        part.position.set(u.dx * spread, u.dy * spread, u.z + u.lift * spread);
      }
    for (const pair of wings)
      for (const blade of pair.children) {
        const u = blade.userData as { side: number; order: number };
        const beatWing = Math.sin(now / 420 - u.order * 0.75) * (0.035 + open * 0.08);
        blade.rotation.z = u.side * (beatWing * calm + t * 0.5);
        blade.scale.x = 1 + t * 2.5 + open * 0.1; // wings stretch in flight, sweep open for the morph
      }
    sheen.value = x - 500 * size + ((now % 3400) / 3400) * 1000 * size;

    const fade = intro * (1 - range(t, [0, 0.3]));
    logo.visible = fade > 0.001;
    for (const m of logoMats) m.opacity = fade;
    for (const m of logoEdges) m.opacity = fade * (0.18 + 0.5 * spread);
    glow.visible = logo.visible;
    glow.position.set(x, y, -120);
    glow.scale.set(size * 420, size * 300, 1);
    (glow.material as THREE.MeshBasicMaterial).opacity = fade;

    const ringFade = intro * (beat >= 0 ? 1 : 0.4) * (1 - range(t, [0, 0.4]));
    rings.forEach((ring, i) => {
      ring.visible = ringFade > 0.001;
      (ring.material as THREE.MeshBasicMaterial).opacity = ringFade * 0.6;
      ring.position.set(x, y + float, 0);
      ring.scale.setScalar(size * (i ? 122 : 106) * (1 + t + open * 0.12));
      ring.rotation.z = (i ? -1 : 1) * (turn.value * 0.8 + now / 5000);
    });

    morph.visible = t > 0 && t < 1;
    if (morph.visible) {
      const k = smooth(t);
      morph.position.set(mix(x, L.map[0], k), mix(y, L.map[1], k), 0);
      const key = t + Math.round(s * 200) * 10;
      if (key !== built) shape(t, s);
      built = key;
    }

    map.visible = t >= 1;
    if ((t > 0.9 && wide) !== mapOn) labels.toggleAttribute("data-on", (mapOn = !mapOn));
    const lit = range(p, T3.lit) * pins.length;
    pins.forEach((pin, i) => {
      const k = smooth(clamp(lit - i));
      pin.scale.setScalar(mix(1.8, 4.5, k));
      pin.children[1].visible = k > 0.5;
      pin.children[1].scale.setScalar(1 + 0.18 * Math.sin(now / 420 + i));
    });

    // Smear follows the travel speed (about a 1/25 s shutter); below a few pixels it is off.
    const smear = THREE.MathUtils.clamp((move.x.velocity * 0.015) / w, -0.025, 0.025);
    blur.render(scene, camera, Math.abs(smear * w) > 2 && t < 1 ? smear : 0);
  };

  let raf = 0;
  const loop = (now: number) => {
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    last = 0;
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
  });
  const ro = new ResizeObserver(layout);
  layout();
  io.observe(frame);
  ro.observe(frame);
  if (!coarse) addEventListener("pointermove", onMove, { passive: true });
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("pointermove", onMove);
    renderer.domElement.removeEventListener("webglcontextlost", onLost);
    blur.dispose();
    glowMap.dispose();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
  };
}
