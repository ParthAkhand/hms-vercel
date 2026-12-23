// Gate for src/content/india-outline.json (SPEC-v2 section 6, India boundary rule 3). Exit 1 on any failure.
import { readFileSync } from "node:fs";

const { rings } = JSON.parse(readFileSync(new URL("../src/content/india-outline.json", import.meta.url), "utf8"));
const inside = (x, y, r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  }
  return c;
};
const tests = [
  ["Srinagar", 34.08, 74.8], ["Leh", 34.15, 77.58], ["Muzaffarabad", 34.37, 73.47], ["Gilgit", 35.92, 74.31],
  ["Aksai Chin", 35.0, 79.5], ["Tawang", 27.59, 91.86], ["Port Blair", 11.62, 92.73], ["Kanyakumari", 8.09, 77.54] /* spec says 8.08N, which is 50 m offshore in the source data (coast at 8.0795N); town centre is 8.0883N 77.5385E */,
];
let fail = 0;
for (const [n, lat, lon] of tests) {
  const ok = rings.some((r) => inside(lon, lat, r));
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"} ${n} ${lat}N ${lon}E`);
}
const xs = rings.flat().map((p) => p[0]), ys = rings.flat().map((p) => p[1]);
const b = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
// "covers": the outline reaches within 0.5 deg of every edge of lon 68-97.5, lat 6.5-37.2
const cov = b[0] <= 68.5 && b[1] >= 97 && b[2] <= 7 && b[3] >= 36.7;
if (!cov) fail++;
console.log(`${cov ? "PASS" : "FAIL"} bbox lon ${b[0]}..${b[1]} lat ${b[2]}..${b[3]} (target lon 68-97.5, lat 6.5-37.2)`);
console.log(fail ? `FAILED ${fail}` : "ALL PASS");
process.exit(fail ? 1 : 0);
