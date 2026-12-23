// Single source of truth for colour (Night Forest). Feeds the CSS variable block (layout.tsx),
// Tailwind (via vars) and the 3D hero. No hex values anywhere else.
export const COLORS = {
  bg: "#0B1410", deep: "#070D0A", raised: "#13221B", raised2: "#1B3025",
  ink: "#F4F7F3", muted: "#A5B7AC", line: "#2D4438", "line-strong": "#6E8A7B",
  accent: "#E5B94E", "accent-ink": "#0B1410", "accent-text": "#E5B94E", award: "#E5B94E",
  focus: "#E5B94E", ok: "#5FD39B", danger: "#FF8A7A",
  "glow-a": "#1F7A55", "glow-b": "#E5B94E", "glow-c": "#0F3B2A",
  "p-a": "#E5B94E", "p-hot": "#FFF3C4", "p-ring": "#E5B94E",
} as const;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

/** CSS variables, rendered once into <style> in the root layout. A band section sits on the deep ground. */
export function themeCss(): string {
  const vars = Object.entries(COLORS).map(([k, v]) => `--c-${k}:${channels(v)}`);
  return `:root{${vars.join(";")}}\n[data-ground="band"]{--c-bg:${channels(COLORS.deep)}}`;
}
