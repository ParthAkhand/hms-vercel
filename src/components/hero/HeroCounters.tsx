"use client";
import { useTransform } from "framer-motion";
import { CountUp } from "@/components/motion/CountUp";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { COUNTERS } from "@/content/site";
import { useHero } from "./HeroDriver";
import { T3 } from "./timeline";

/** Final values are in the server HTML. Pinned: they count when the first city lights (progress .6, or T3.lit in 3D). Otherwise on enter-view. */
export function HeroCounters() {
  const { progress, pinned, threeD } = useHero();
  const started = useTransform(progress, (p): number => (p >= (threeD ? T3.lit[0] : 0.6) ? 1 : 0));
  return (
    <>
      <dl className="hero-counters">
        {COUNTERS.items.map((c) => (
          <div key={c.label}>
            <dt>{c.label}</dt>
            <dd>
              <CountUp value={c.value} trigger={pinned ? started : undefined} />
            </dd>
          </div>
        ))}
      </dl>
      {COUNTERS.confirm ? (
        <p className="hero-counters-note">
          <ConfirmTag />
        </p>
      ) : null}
    </>
  );
}
