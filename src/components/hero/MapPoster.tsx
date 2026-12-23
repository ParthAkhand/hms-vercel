import outline from "@/content/india-outline.json";
import { CITIES } from "@/content/cities";
import { CITY_POINTS, MAP_ASPECT, project } from "./project";

// The flat fallback map: the verified Government of India outline and the city markers. The names are the chips below it.
const VW = 1000;
const VH = VW / MAP_ASPECT;
const f = (n: number) => n.toFixed(1);

const OUTLINE_D = (outline.rings as number[][][])
  .map((ring) => ring.map(([lon, lat], i) => { const p = project(lon, lat); return `${i ? "L" : "M"}${f(p.u * VW)} ${f(p.v * VH)}`; }).join("") + "Z")
  .join("");

export function MapPoster() {
  return (
    <div className="hero-mapframe" style={{ "--map-aspect": MAP_ASPECT } as React.CSSProperties}>
      <svg viewBox={`0 0 ${VW} ${f(VH)}`} aria-hidden="true" focusable="false">
        <path className="hero-outline" d={OUTLINE_D} />
        {CITY_POINTS.map((c, i) => (
          <circle key={c.name} className="hero-dot" cx={f(c.u * VW)} cy={f(c.v * VH)} r="8" style={{ "--i": i } as React.CSSProperties} />
        ))}
      </svg>
    </div>
  );
}

/** Real-text city list: visible chips, except next to the 3D network map (cards) where it is screen-reader only. West to east = lighting order. */
export function CityChips() {
  return (
    <ul className="hero-chips" aria-label="Cities we have worked in">
      {CITIES.map((c, i) => (
        <li key={c.name} style={{ "--i": i } as React.CSSProperties}>
          {c.name}
        </li>
      ))}
    </ul>
  );
}
