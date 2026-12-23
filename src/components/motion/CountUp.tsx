"use client";
import { animate, useInView, useReducedMotion, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { dur, ease } from "@/lib/motion";

type Props = {
  value: string;
  /** boolean, or a MotionValue (starts when it is > 0). Omitted: starts on enter-view. */
  trigger?: boolean | MotionValue<number>;
  duration?: number;
  className?: string;
};

const RE = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/** Final text is in the server HTML. With motion it resets to 0 on mount, then counts once. */
export function CountUp({ value, trigger, duration = dur.hero, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [mvOn, setMvOn] = useState(false);
  const [ready, setReady] = useState(false);
  const started = useRef(false);
  const match = RE.exec(value);

  useEffect(() => {
    if (typeof trigger !== "object") return;
    const check = (v: number) => v > 0 && setMvOn(true);
    check(trigger.get());
    return trigger.on("change", check);
  }, [trigger]);

  const on = trigger === undefined ? seen : typeof trigger === "object" ? mvOn : trigger;

  // Reset to zero before the first paint after hydration (the opacity guard in CSS hides the flash).
  useEffect(() => {
    const el = ref.current;
    if (!el || !match || reduce || !document.documentElement.classList.contains("motion")) return;
    el.textContent = match[1] + "0" + match[3];
    setReady(true);
  }, [match, reduce]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || !on || started.current || reduce || !document.documentElement.classList.contains("motion")) return;
    started.current = true;
    const target = parseFloat(match[2].replace(/,/g, ""));
    const grouped = match[2].includes(",");
    const decimals = match[2].split(".")[1]?.length ?? 0;
    const fmt = (v: number) =>
      v.toLocaleString("en-US", { useGrouping: grouped, minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const c = animate(0, target, {
      duration,
      ease,
      onUpdate: (v) => (el.textContent = match[1] + fmt(v) + match[3]),
      onComplete: () => (el.textContent = value),
    });
    // Strict Mode mounts effects twice: without this reset the 2nd run is skipped and the number stays at 0.
    return () => {
      c.stop();
      started.current = false;
    };
  }, [on, match, reduce, duration, value]);

  return (
    <span
      ref={ref}
      data-countup=""
      data-ready={ready ? "" : undefined}
      className={`inline-block tabular-nums ${className ?? ""}`}
      style={{ minWidth: `${value.length}ch` }}
    >
      {value}
    </span>
  );
}
