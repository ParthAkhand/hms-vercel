"use client";
import { useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { spring } from "@/lib/motion";
import { HOLD } from "./legs";
import "./timeline.css";

type Props = { signs: { label: string }[]; children: ReactNode };

/**
 * Owns the section. Without motion, a tall screen or WebGL it stays a plain list (the server markup).
 * Otherwise the frame pins, the three.js road scene loads when near, and the card of the nearest sign shows.
 * Card state is written straight to the markup, so scrolling never re-renders React.
 */
export function TimelineStage({ signs, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const count = signs.length;
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, spring.follow);
  const active = useRef(-1);

  const show = (p: number) => {
    const el = root.current;
    if (!el || el.dataset.mode !== "pinned") return;
    const j = Math.min(Math.max(p / HOLD, 0), 1);
    el.style.setProperty("--p", String(j));
    el.style.setProperty("--fly", String(Math.min(Math.max((p - HOLD) / (1 - HOLD), 0), 1))); // take-off at the end
    const i = Math.round(j * Math.max(1, count - 1));
    if (i === active.current) return;
    active.current = i;
    el.querySelectorAll("li").forEach((li, j) => li.toggleAttribute("data-on", j === i));
  };
  useMotionValueEvent(scrollYProgress, "change", show);

  useEffect(() => {
    const el = root.current;
    const mount = canvas.current;
    if (!el || !mount) return;
    const tall = matchMedia("(min-height: 560px)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    let dispose: (() => void) | undefined;
    let run = 0;

    const stop = () => {
      run++;
      dispose?.();
      dispose = undefined;
      delete el.dataset.mode;
      delete el.dataset.three;
      active.current = -1;
    };
    const start = () => {
      if (calm.matches || !tall.matches) return;
      el.dataset.mode = "pinned";
      show(scrollYProgress.get());
      if (!near) return;
      const mine = ++run;
      import("./scene")
        .then(({ createScene }) => createScene({ mount, frame: mount, signs, progress, onLost: stop }))
        .then((d) => {
          if (mine !== run) return d();
          dispose = d;
          el.dataset.three = "on";
        })
        .catch(() => mine === run && stop()); // no WebGL or a failed load: the plain list stays
    };
    const sync = () => {
      stop();
      start();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || near) return;
        near = true;
        sync();
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    tall.addEventListener("change", sync);
    calm.addEventListener("change", sync);
    sync();
    return () => {
      io.disconnect();
      tall.removeEventListener("change", sync);
      calm.removeEventListener("change", sync);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signs and count are static for the page's life
  }, []);

  return (
    <div ref={root} className="tl" style={{ "--n": count } as React.CSSProperties}>
      <div className="tl-frame">
        <div ref={canvas} className="tl-canvas" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
