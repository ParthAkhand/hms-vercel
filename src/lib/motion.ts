// Motion tokens. Mirrored as CSS vars in src/styles/motion.css. Only transform and opacity animate.
export const ease = [0.16, 1, 0.3, 1] as const;
export const easeInOut = [0.65, 0, 0.35, 1] as const;
export const dur = { fast: 0.24, base: 0.6, slow: 0.9, hero: 1.4 } as const;
export const spring = {
  ui: { type: "spring", stiffness: 400, damping: 30 },
  follow: { type: "spring", stiffness: 140, damping: 20, mass: 0.8 },
  layout: { type: "spring", stiffness: 260, damping: 32 },
} as const;
export const stagger = (i: number) => Math.min(i * 0.06, 0.42);
export const lift = 24;
