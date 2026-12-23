"use client";
import { m } from "framer-motion";
import { useEffect, useState } from "react";
import { ServicesMotion } from "@/components/motion/ServicesMotion";
import { ease } from "@/lib/motion";

// Skipped on first load so SSR HTML is fully visible (no-JS safe); later route changes fade + rise.
let navigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => navigated);
  useEffect(() => {
    navigated = true;
  }, []);
  return (
    <m.div
      data-motion=""
      initial={animate ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease }}
    >
      <ServicesMotion>{children}</ServicesMotion>
    </m.div>
  );
}
