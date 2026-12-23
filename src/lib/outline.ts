// Closed-outline helpers shared by the hero shape morph (logo to India).
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

/** `n` evenly spaced points around a closed outline, clockwise, starting nearest to the point `top`. */
export function resample(points: THREE.Vector2[], top: THREE.Vector2, n: number): THREE.Vector2[] {
  const closed = [...points, points[0]];
  const len = [0];
  for (let i = 1; i < closed.length; i++) len.push(len[i - 1] + closed[i].distanceTo(closed[i - 1]));
  const total = len[len.length - 1];
  const out: THREE.Vector2[] = [];
  for (let i = 0, j = 1; i < n; i++) {
    const d = (total * i) / n;
    while (len[j] < d) j++;
    out.push(closed[j - 1].clone().lerp(closed[j], (d - len[j - 1]) / (len[j] - len[j - 1] || 1)));
  }
  if (!THREE.ShapeUtils.isClockWise(out)) out.reverse();
  let start = 0;
  out.forEach((p, i) => p.distanceTo(top) < out[start].distanceTo(top) && (start = i));
  return [...out.slice(start), ...out.slice(0, start)];
}

export function stroke(points: THREE.Vector2[], width: number): THREE.BufferGeometry {
  const style = SVGLoader.getStrokeStyle(width, "#fff", "round", "round", 4);
  return SVGLoader.pointsToStroke([...points, points[0]], style) ?? new THREE.BufferGeometry();
}
