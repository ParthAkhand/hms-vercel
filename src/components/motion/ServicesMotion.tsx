"use client";
import { LazyMotion } from "framer-motion";
import { usePathname } from "next/navigation";

const loadMax = () => import("./features-max").then((m) => m.default);

/** Services uses layout animation (domMax). Rendered by template.tsx, which remounts on every route. */
export function ServicesMotion({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (!path.startsWith("/services")) return <>{children}</>;
  return (
    <LazyMotion features={loadMax} strict>
      {children}
    </LazyMotion>
  );
}
