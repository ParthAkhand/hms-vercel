import { MAP_ASPECT } from "./project";

// The network map is laid out in the pixel space of the approved design image (1988 wide), so the cards, leaders and map keep
// their exact proportions at any size. D is the frame that holds everything; MAP is where the India map sits inside it.
export const D = { x: 30, y: 205, w: 1930, h: 1575 } as const;
export const R = D.w / D.h;
const H = 1186;
export const MAP = { h: H, w: H * MAP_ASPECT, x: 982.5 - (H * MAP_ASPECT) / 2, y: 390 } as const;

/** u, v of the map box (0..1) to design px. */
export const at = (u: number, v: number): [number, number] => [MAP.x + u * MAP.w, MAP.y + v * MAP.h];
