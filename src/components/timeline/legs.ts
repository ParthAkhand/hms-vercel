// Which traveller carries the story at each milestone (timeline.md §6 A). Pure, so the scene and the checks share it.
export const LEGS = ["walker", "bicycle", "motorbike", "car", "bus", "helicopter", "plane"] as const;
/** The journey ends at this share of the scroll; the rest holds the last traveller, fully formed, on screen. */
export const HOLD = 0.88;
export type Leg = (typeof LEGS)[number];

/** Leg index for milestone i of n. Up to 7 milestones spread over all 7 legs; beyond that they are spread evenly, so every leg is still used. */
export function legFor(i: number, n: number): number {
  if (n <= 1) return 0;
  return n <= LEGS.length ? Math.round((i * (LEGS.length - 1)) / (n - 1)) : Math.floor((i * LEGS.length) / n);
}
