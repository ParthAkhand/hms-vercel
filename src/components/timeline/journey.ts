// The person in the first three legs: walks to the parked bicycle, gets on, rides it, moves to the
// motorbike as it transforms, and sits down into the car. Pure functions of the sign index u, so it reverses.
import { STRIDE, type Clip } from "./vehicles";

const CRANK_TURN = 0.9 * 2 * Math.PI; // distance per turn of the pedals, as in vehicles.ts
const WALK = 5; // world units the walker covers before the bicycle
const OFF_X = -0.6, OFF_Z = -0.38; // where the walker stands to get on, from the bicycle (OFF in blender/rider.py)

type Args = { bicycle: number; motorbike: number; car: number; spacing: number; span: number };

const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (v: number) => ((v % 1) + 1) % 1;
/** Position p0 to p1 over u0..u1, with the speeds (per unit of u) at both ends. */
function hermite(u: number, u0: number, u1: number, p0: number, p1: number, v0: number, v1: number) {
  const d = u1 - u0, t = clamp((u - u0) / d), t2 = t * t, t3 = t2 * t;
  return p0 * (2 * t3 - 3 * t2 + 1) + v0 * d * (t3 - 2 * t2 + t) + p1 * (3 * t2 - 2 * t3) + v1 * d * (t3 - t2);
}

export function createJourney({ bicycle, motorbike, car, spacing, span }: Args) {
  const mount = bicycle - 0.5, mounted = bicycle - 0.1; // the second card arrives as the leg goes over
  const shift = motorbike - span, board = car - span;
  const from = mount - 0.5;
  // Parked a few steps ahead: scrolling is fast, so a longer walk makes the legs a blur.
  const arrive = from * spacing + WALK;
  const bikeX = arrive - OFF_X;
  // whole turns of the crank by the transformation, whose first frame has it at rest
  const perUnit = (Math.round((shift * spacing - bikeX) / CRANK_TURN) * CRANK_TURN) / (shift * spacing - bikeX);

  return (u: number) => {
    let x = u * spacing;
    if (u > from && u < mount) x = hermite(u, from, mount, from * spacing, arrive, 0, 0);
    else if (u >= mount && u < mounted) x = arrive + (bikeX - arrive) * smooth((u - mount) / (mounted - mount));
    else if (u >= mounted && u < shift) x = hermite(u, mounted, shift, bikeX, shift * spacing, 0, spacing);

    const rolled = u < mounted ? 0 : x - bikeX;
    const crank = rolled * perUnit;
    let clip: Clip, f: number, riderX = x, riderY = 0, riderZ = 0, visible = true;
    if (u < mount) {
      clip = "Walk";
      f = wrap((x - arrive) / STRIDE);
      riderZ = OFF_Z * smooth(clamp((x - arrive + 4) / 4)); // drifts to the far side of the bicycle
    } else if (u < mounted) {
      clip = "Mount";
      f = (u - mount) / (mounted - mount);
      riderX = bikeX;
    } else if (u < shift) {
      clip = "Pedal";
      f = wrap(crank / CRANK_TURN);
    } else if (u < board) {
      clip = "Shift";
      f = clamp((u - shift) / span);
    } else {
      clip = "Board";
      f = clamp((u - board) / span);
      riderY = 0.22 * Math.sin(Math.PI * clamp((f - 0.08) / 0.82)) ** 2; // lifts with the machine (shift.py hop)
      visible = f < 0.72; // by then the car's sides are up round the seat
    }
    return { x, bikeX: u < mounted ? bikeX : x, rolled, crank, clip, f, riderX, riderY, riderZ, visible };
  };
}
