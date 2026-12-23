// Scroll timeline of the 3D hero (night theme), in 0..1 of the pinned stage. The CSS in hero.css mirrors s1/s2.
// Scroll only picks the beat; travel, spin and text then play on their own clock, so they look the same at any scroll speed.
export const T3 = {
  starts: [0.1, 0.29, 0.46, 0.63], // FM, WM, Technology, map
  morph: [0.65, 0.78],
  lit: [0.77, 0.94],
  stage2: 0.68,
} as const;

/** -1 headline, 0..2 services, 3 map. */
export const beatAt = (p: number) => T3.starts.filter((s) => p >= s).length - 1;

/** Side of each service text; the logo travels to the other side. */
export const SIDES = ["right", "left", "right"] as const;
