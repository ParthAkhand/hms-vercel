"use client";
import { m, useMotionValue, useSpring } from "framer-motion";
import type { PointerEvent, ReactNode } from "react";
import { spring } from "@/lib/motion";

/** Row list with a glow that follows the mouse (transform only). Touch and reduced motion: no glow. */
export function ServeList({ children }: { children: ReactNode }) {
  const x = useSpring(useMotionValue(0), spring.follow);
  const y = useSpring(useMotionValue(0), spring.follow);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left - r.width / 2);
    y.set(e.clientY - r.top - r.height / 2);
  };
  return (
    <div className="serve-list relative overflow-hidden" onPointerMove={onMove}>
      <m.span aria-hidden="true" className="serve-spot" style={{ x, y }} />
      <ul className="relative">{children}</ul>
    </div>
  );
}
