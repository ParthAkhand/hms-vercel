"use client";
import { m } from "framer-motion";
import { usePointerFollow } from "./usePointerFollow";
import { spring } from "@/lib/motion";

type Props = { children: React.ReactNode; className?: string; depth?: number };

/** Pointer tilt up to 5deg, a moving highlight and a translateZ lift on hover. */
export function TiltCard({ children, className, depth = 18 }: Props) {
  const p = usePointerFollow({ shift: 0, tilt: 5 });
  return (
    <div style={{ perspective: 900 }} className="h-full">
      <m.div
        ref={p.ref}
        onPointerMove={p.onPointerMove}
        onPointerLeave={p.onPointerLeave}
        whileHover={p.reduce ? undefined : { z: depth }}
        transition={spring.ui}
        className={`group relative h-full overflow-hidden ${className ?? ""}`}
        style={{ rotateX: p.rotateX, rotateY: p.rotateY, transformStyle: "preserve-3d" }}
      >
        <m.span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -ml-40 -mt-40 h-80 w-80 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ x: p.hx, y: p.hy, background: "radial-gradient(closest-side, rgb(var(--c-glow-a) / 0.35), transparent)" }}
        />
        <div className="relative h-full">{children}</div>
      </m.div>
    </div>
  );
}
