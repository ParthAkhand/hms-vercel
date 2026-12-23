"use client";
import { LazyMotion, MotionConfig } from "framer-motion";
import { useEffect } from "react";
import { SmoothScroll } from "./SmoothScroll";
import { RevealObserver } from "./RevealObserver";

const loadBase = () => import("./features").then((m) => m.default);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  // Keep html.motion in step with the OS setting, including live changes.
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => document.documentElement.classList.toggle("motion", !mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadBase} strict>
        <SmoothScroll />
        <RevealObserver />
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
