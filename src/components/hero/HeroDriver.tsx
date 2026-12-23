"use client";
import { useMotionValueEvent, useScroll, useSpring, type MotionValue } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { spring } from "@/lib/motion";
import { CITIES } from "@/content/cities";
import { T3 } from "./timeline";

type HeroCtx = {
  /** Smoothed 0..1 progress through the pinned stage. */
  progress: MotionValue<number>;
  /** True while the sticky pin is active (motion allowed, viewport tall enough). */
  pinned: boolean;
  /** True while the night-theme 3D stage is running; it uses its own timeline (timeline.ts). */
  threeD: boolean;
  setThreeD: (on: boolean) => void;
};

const Ctx = createContext<HeroCtx | null>(null);
export function useHero(): HeroCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useHero outside HeroDriver");
  return c;
}

/** Lit count: 0 until `from`, all cities by `to`. */
const litCount = (p: number, from: number, to: number) => Math.floor(Math.min(Math.max((p - from) / (to - from), 0), 1) * CITIES.length);

/** Owns the section, the scroll track and the CSS variables (--p, --lit, data-stage) that the hero CSS reads. */
export function HeroDriver({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, spring.follow);
  const [pinned, setPinned] = useState(false);
  const last = useRef({ lit: -1, stage: -1 });
  const [threeD, setThreeD] = useState(false);

  const write = useCallback((p: number) => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--p", p.toFixed(4));
    const lit = threeD ? litCount(p, ...T3.lit) : litCount(p, 0.6, 0.9);
    if (lit !== last.current.lit) {
      last.current.lit = lit;
      el.style.setProperty("--lit", String(lit));
    }
    // Stage 0 (3D only): between headline and proof, so the faded headline's buttons cannot be clicked.
    const stage = p > (threeD ? T3.stage2 : 0.58) ? 2 : threeD && p > T3.starts[0] + 0.01 ? 0 : 1;
    if (stage !== last.current.stage) {
      last.current.stage = stage;
      el.dataset.stage = String(stage);
    }
  }, [threeD]);
  useMotionValueEvent(progress, "change", write);

  useEffect(() => {
    const frame = root.current?.querySelector(".hero-frame");
    if (!frame) return;
    const check = () => setPinned(getComputedStyle(frame).position === "sticky");
    check();
    write(progress.get());
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", check);
    return () => {
      mo.disconnect();
      removeEventListener("resize", check);
    };
  }, [progress, write]);

  const value = useMemo(() => ({ progress, pinned, threeD, setThreeD }), [progress, pinned, threeD]);
  return (
    <Ctx.Provider value={value}>
      <section ref={root} className="hero" aria-label="Human Matrix Group">
        <div ref={track} className="hero-track">
          {children}
        </div>
      </section>
    </Ctx.Provider>
  );
}
