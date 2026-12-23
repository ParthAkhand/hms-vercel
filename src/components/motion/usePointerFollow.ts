"use client";
import { useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef, type PointerEvent } from "react";
import { spring } from "@/lib/motion";

/** Shared pointer maths for Magnetic and TiltCard: sprung shift, tilt and a highlight position. */
export function usePointerFollow({ shift, tilt }: { shift: number; tilt: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const nx = useMotionValue(0); // -1..1
  const ny = useMotionValue(0);
  const hx = useMotionValue(0); // highlight centre, px from element centre
  const hy = useMotionValue(0);
  const sx = useSpring(nx, spring.follow);
  const sy = useSpring(ny, spring.follow);
  const shx = useSpring(hx, spring.follow);
  const shy = useSpring(hy, spring.follow);
  const x = useTransform(sx, (v) => v * shift);
  const y = useTransform(sy, (v) => v * shift);
  const rotateY = useTransform(sx, (v) => v * tilt);
  const rotateX = useTransform(sy, (v) => -v * tilt);

  const onPointerMove = (e: PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    nx.set(Math.max(-1, Math.min(1, dx / (r.width / 2))));
    ny.set(Math.max(-1, Math.min(1, dy / (r.height / 2))));
    hx.set(dx);
    hy.set(dy);
  };
  const onPointerLeave = () => {
    nx.set(0); ny.set(0); hx.set(0); hy.set(0);
  };
  return { ref, reduce: !!reduce, x, y, rotateX, rotateY, hx: shx, hy: shy, onPointerMove, onPointerLeave };
}
