import outline from "@/content/india-outline.json";
import borders from "@/content/india-borders.json";
import { CITIES } from "@/content/cities";
import { D, R, at } from "./netdesign";
import { project } from "./project";

// The network map from the approved design: India with state lines, glowing city dots, six region cards and elbow leaders.
// Everything is in design px (netdesign.ts); the cards are HTML so the names stay real text. Reveal is CSS, driven by --lit.
const f = (n: number) => n.toFixed(1);
const xy = ([lon, lat]: number[]) => {
  const p = project(lon, lat);
  return at(p.u, p.v).map(f).join(" ");
};
const line = (pts: number[][]) => pts.map((p, i) => `${i ? "L" : "M"}${xy(p)}`).join("");
const OUTLINE = (outline.rings as number[][][]).map((r) => line(r) + "Z").join("");
const idx = (name: string) => CITIES.findIndex((c) => c.name === name);
const dot = (name: string) => {
  const c = CITIES[idx(name)];
  const p = project(c.lon, c.lat);
  return at(p.u, p.v);
};

type Row = { t: string[]; sub?: string[]; c?: string[] };
type Card = { name: string; x: number; y: number; w: number; h: number; rows: Row[] };
const CARDS: Card[] = [
  { name: "North", x: 58, y: 393, w: 362, h: 495, rows: [{ t: ["Dehradun"] }, { t: ["Delhi NCR"], sub: ["Delhi, Gurugram,", "Ghaziabad, Faridabad"], c: ["Delhi", "Gurugram", "Ghaziabad", "Faridabad"] }, { t: ["Jaipur"] }, { t: ["Agra"] }, { t: ["Hindaun"] }, { t: ["Lucknow"] }] },
  { name: "Central", x: 58, y: 958, w: 362, h: 472, rows: [{ t: ["Gwalior"] }, { t: ["Shivpuri", "Orchha"] }, { t: ["Guna", "Raghogarh"] }, { t: ["Bhopal", "Ujjain"] }, { t: ["Dewas", "Indore"] }, { t: ["Pithampur", "Dhar"] }, { t: ["Mhow"] }] },
  { name: "West & Southwest", x: 152, y: 1487, w: 361, h: 262, rows: [{ t: ["Dondaicha"] }, { t: ["Pimpri Chinchwad"] }, { t: ["Pune"] }] },
  { name: "East & Northeast", x: 1568, y: 565, w: 362, h: 262, rows: [{ t: ["Patna"] }, { t: ["Howrah"] }, { t: ["Nagaland"] }] },
  { name: "Central East", x: 1320, y: 1020, w: 313, h: 262, rows: [{ t: ["Chhindwara"] }, { t: ["Raipur"] }, { t: ["Nagpur"] }] },
  { name: "South", x: 1045, y: 1412, w: 313, h: 262, rows: [{ t: ["Nizampet"] }, { t: ["Secunderabad"] }, { t: ["Hyderabad"] }] },
];

// Leader: out of the card edge at `from`, level to x = t1, then straight to the city (or, with t2, to x = t2 at the city's height, then level in).
type Leader = { from: [number, number]; t1: number; t2?: number; to: string };
const LEADERS: Leader[] = [
  { from: [420, 490], t1: 572, to: "Dehradun" },
  { from: [420, 549], t1: 526, to: "Delhi" },
  { from: [420, 1005], t1: 473, t2: 601, to: "Indore" },
  { from: [513, 1535], t1: 563, to: "Pune" },
  { from: [1568, 657], t1: 1240, to: "Patna" },
  { from: [1320, 1117], t1: 1222, to: "Chhindwara" },
  { from: [1320, 1175], t1: 1170, to: "Raipur" },
  { from: [1320, 1228], t1: 1135, to: "Nagpur" },
  { from: [1045, 1460], t1: 995, to: "Hyderabad" },
];

const pct = (v: number, o: number, s: number) => `${(((v - o) / s) * 100).toFixed(3)}%`;
const place = (x: number, y: number) => ({ left: pct(x, D.x, D.w), top: pct(y, D.y, D.h) });

export function NetworkMap() {
  return (
    <div className="hm" style={{ "--r": R } as React.CSSProperties}>
      <svg viewBox={`${D.x} ${D.y} ${D.w} ${D.h}`} aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="hm-core"><stop offset="0" stopColor="#FFF6CF" /><stop offset="0.5" stopColor="#F3D577" /><stop offset="1" stopColor="#E5B94E" /></radialGradient>
          <radialGradient id="hm-halo"><stop offset="0" stopColor="#E5B94E" stopOpacity="0.5" /><stop offset="1" stopColor="#E5B94E" stopOpacity="0" /></radialGradient>
          <clipPath id="hm-clip"><path d={OUTLINE} /></clipPath>
        </defs>
        <g clipPath="url(#hm-clip)" className="hm-borders">
          {(borders.lines as number[][][]).map((l, i) => (
            <path key={i} d={line(l)} />
          ))}
        </g>
        <path className="hm-outline" d={OUTLINE} />
        {LEADERS.map((l) => {
          const [dx, dy] = dot(l.to);
          const pts = [l.from, [l.t1, l.from[1]], ...(l.t2 ? [[l.t2, dy]] : []), [dx, dy]];
          return <path key={l.to} className="hm-leader" pathLength="1" style={{ "--i": idx(l.to) } as React.CSSProperties} d={pts.map(([x, y], k) => `${k ? "L" : "M"}${f(x)} ${f(y)}`).join("")} />;
        })}
        {CITIES.map((c, i) => {
          const [x, y] = dot(c.name);
          return (
            <g key={c.name} className="hm-dot" style={{ "--i": i } as React.CSSProperties} transform={`translate(${f(x)} ${f(y)})`}>
              <circle r="38" fill="url(#hm-halo)" />
              <circle r="22" className="hm-ring" />
              <circle r="12" fill="url(#hm-core)" />
            </g>
          );
        })}
      </svg>
      <div className="hm-title" style={place(887, 292)}>
        <b>Our network across India</b>
        <span>{CITIES.length} Cities &amp; Regions</span>
      </div>
      {CARDS.map((c) => (
        <section
          key={c.name}
          className="hm-card"
          style={{ ...place(c.x, c.y), width: pct(c.x + c.w, c.x, D.w), height: pct(c.y + c.h, c.y, D.h), "--i": Math.min(...c.rows.flatMap((r) => r.c ?? r.t).map(idx)) } as React.CSSProperties}
        >
          <h3>{c.name}</h3>
          <ul>
            {c.rows.map((r) => (
              <li key={r.t[0]}>
                <span>
                  {r.t.flatMap((n, k) => (k ? [<i key={`s${n}`} className="hm-sep" />, n] : [n]))}
                </span>
                {r.sub ? <small>{r.sub.map((s, k) => (k ? [<br key={s} />, s] : s))}</small> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
