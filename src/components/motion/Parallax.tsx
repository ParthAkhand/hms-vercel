"use client";
import { m, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { spring } from "@/lib/motion";

/** ±24px vertical drift on scroll. The child is scaled up so edges never show. */
export function Parallax({ children, range = 24 }: { children: React.ReactNode; range?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const raw = useTransform(scrollYProgress, [0, 1], [-range, range]);
  const y = useSpring(raw, spring.follow);
  return (
    <div ref={ref} className="h-full w-full overflow-hidden">
      {/* Reduced motion is handled in CSS so server and client markup match. */}
      <m.div data-motion="" style={{ y }} className="h-full w-full">
        <div className="h-full w-full motion-safe:scale-[1.12]">{children}</div>
      </m.div>
    </div>
  );
}
