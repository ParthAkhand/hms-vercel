import { CITIES } from "@/content/cities";

// Plain equirectangular (plate carree), fitted to the map bounds: this is the shape of the approved network-map design.
// Used for the outline, the city markers and the HTML labels, so all three line up.
// Bounds follow the verified outline (lon 68.14..97.36, lat 6.75..37.05) with a small margin.
export const MAP_BOUNDS = { lonMin: 67.9, lonMax: 97.6, latMin: 6.5, latMax: 37.3 } as const;

const K = 1;
const W = (MAP_BOUNDS.lonMax - MAP_BOUNDS.lonMin) * K;
const H = MAP_BOUNDS.latMax - MAP_BOUNDS.latMin;

/** width / height of the map box. */
export const MAP_ASPECT = W / H;

/** lon/lat to 0..1 inside the map box (u right, v down). */
export function project(lon: number, lat: number): { u: number; v: number } {
  return {
    u: ((lon - MAP_BOUNDS.lonMin) * K) / W,
    v: (MAP_BOUNDS.latMax - lat) / H,
  };
}

export const CITY_POINTS = CITIES.map((c) => ({ ...c, ...project(c.lon, c.lat) }));
