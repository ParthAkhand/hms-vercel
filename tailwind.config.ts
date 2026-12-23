import type { Config } from "tailwindcss";

const c = (role: string) => `rgb(var(--c-${role}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: c("bg"), deep: c("deep"), raised: c("raised"), raised2: c("raised2"),
        ink: c("ink"), muted: c("muted"), line: c("line"), "line-strong": c("line-strong"),
        accent: c("accent"), "accent-ink": c("accent-ink"), "accent-text": c("accent-text"),
        award: c("award"), focus: c("focus"), ok: c("ok"), danger: c("danger"),
        "glow-a": c("glow-a"), "glow-b": c("glow-b"), "glow-c": c("glow-c"),
      },
      fontFamily: {
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        xl: ["var(--fs-xl)", { lineHeight: "1.15" }],
        "2xl": ["var(--fs-2xl)", { lineHeight: "1.08" }],
        "3xl": ["var(--fs-3xl)", { lineHeight: "1.02" }],
      },
      maxWidth: { site: "1240px" },
      borderRadius: { card: "16px" },
      keyframes: {
        "word-rise": { from: { transform: "translateY(110%)" }, to: { transform: "translateY(0)" } },
        curtain: { from: { transform: "scaleY(1)" }, to: { transform: "scaleY(0)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
      },
    },
  },
  plugins: [],
};

export default config;
