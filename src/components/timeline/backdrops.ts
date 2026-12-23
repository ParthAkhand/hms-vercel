// One real photograph per leg, stacked behind the see-through canvas (authors: public/models/LICENSES.md).
import { LEGS } from "./legs";

// How far down each photo is cropped (percent): the city legs are blurred and darkened in the file so the prints stand out.
const POS = [100, 70, 60, 40, 55, 100, 100];
// The dark helicopter vanishes against busy rooftops: soften and lighten that photo so it stands out.
const FILTER = ["", "", "", "", "", "blur(6px) brightness(1.2) saturate(0.7)", ""];

export function createBackdrops(mount: HTMLElement) {
  const layers = LEGS.map((leg) => {
    const img = document.createElement("img");
    img.src = `/images/timeline/${leg}.jpg`;
    img.alt = "";
    // Slightly wider than the frame, so it can drift sideways without showing an edge.
    img.style.cssText = `position:absolute;top:0;left:-4%;width:108%;max-width:none;object-fit:cover;object-position:50% ${POS[LEGS.indexOf(leg)]}%;transform-origin:50% 100%;opacity:0`;
    img.style.filter = FILTER[LEGS.indexOf(leg)];
    mount.appendChild(img);
    return img;
  });
  return {
    /** drift: percent sideways; bottom: share of the frame's height the photo covers. */
    set(leg: number, opacity: number, drift: number, bottom: number) {
      const s = layers[leg].style;
      s.opacity = String(opacity);
      s.transform = `translateX(${drift}%)`;
      s.height = `${bottom * 100}%`;
    },
    dispose: () => layers.forEach((img) => img.remove()),
  };
}
