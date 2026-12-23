// Builds src/content/india-outline.json from the Natural Earth India point-of-view file.
// Usage: node scripts/build-outline.mjs <ne_10m_admin_0_countries_ind.geojson>
import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2];
const tol = 0.03; // degrees, Douglas-Peucker
const gj = JSON.parse(readFileSync(src, "utf8"));
const f = gj.features.find((x) => x.properties.ADM0_A3 === "IND");
const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;

function dp(pts, t) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1, md = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1e-9;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > md) { md = d; idx = i; }
  }
  if (md <= t) return [a, b];
  return [...dp(pts.slice(0, idx + 1), t).slice(0, -1), ...dp(pts.slice(idx), t)];
}
// closed rings: split at the middle so the base line is never zero length
const ring = (r) => { const m = r.length >> 1; return [...dp(r.slice(0, m + 1), tol).slice(0, -1), ...dp(r.slice(m), tol)]; };
const area = (r) => Math.abs(r.reduce((s, p, i) => s + (r[i][0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * r[i][1]), 0) / 2);

const rings = polys
  .map((p) => p[0])
  .filter((r) => area(r) > 0.01 || r.length > 8) // keep the mainland and every island that survives simplification
  .map((r) => ring(r).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]))
  .filter((r) => r.length >= 4);

const out = {
  provenance: {
    source: "Natural Earth, India point-of-view admin-0 countries (ne_10m_admin_0_countries_ind), public domain",
    url: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_ind.geojson",
    site: "https://www.naturalearthdata.com",
    licence: "Public domain (naturalearthdata.com/about/terms-of-use)",
    downloaded: "2026-12-12",
    processing: `Feature ADM0_A3=IND, outer rings only, Douglas-Peucker ${tol} deg, rounded to 0.01 deg (scripts/build-outline.mjs)`,
    note: "Government of India depiction. Awaiting visual sign-off by project lead and CTO.",
  },
  rings,
};
writeFileSync("src/content/india-outline.json", JSON.stringify(out));
console.log("rings", rings.length, "points", rings.reduce((s, r) => s + r.length, 0));
