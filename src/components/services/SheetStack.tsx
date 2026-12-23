"use client";
import { m, motionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const LIP = 24; // px each pinned sheet peeks above the next

type Ctx = { covers: MotionValue<number>[]; stacked: boolean[]; els: React.MutableRefObject<(HTMLElement | null)[]> };
const StackCtx = createContext<Ctx | null>(null);

const px = (el: Element, v: string) => parseFloat(getComputedStyle(el).getPropertyValue(v)) || 0;

/**
 * Sheets pin one under the other only at >=1024x760 with motion allowed, and only a sheet that fits under the
 * header and bar stays pinned; a taller one scrolls in the normal flow (and still slides over the pinned ones).
 */
export function SheetStack({ count, children }: { count: number; children: ReactNode }) {
  const [covers] = useState(() => Array.from({ length: count }, () => motionValue(0)));
  const [stacked, setStacked] = useState<boolean[]>(() => Array(count).fill(false));
  const els = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px) and (min-height: 760px)");
    const measure = () => {
      const first = els.current[0];
      const on = mq.matches && document.documentElement.classList.contains("motion") && !!first;
      const room = on ? innerHeight - px(first, "--header-h") - px(first, "--bar-h") - 16 : 0;
      // Sheet i pins i lips lower, so each has its own room.
      const next = els.current.map((el, i) => on && !!el && el.offsetHeight <= room - i * LIP);
      setStacked((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    els.current.forEach((el) => el && ro.observe(el));
    mq.addEventListener("change", measure);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
      removeEventListener("resize", measure);
    };
  }, [count]);

  return <StackCtx.Provider value={{ covers, stacked, els }}>{children}</StackCtx.Provider>;
}

type SheetProps = { index: number; id: string; className?: string; children: ReactNode };

export function Sheet({ index, id, className, children }: SheetProps) {
  const ctx = useContext(StackCtx);
  if (!ctx) throw new Error("Sheet must sit inside SheetStack");
  const { covers, stacked, els } = ctx;
  const ref = useRef<HTMLElement>(null);
  const pinned = stacked[index];

  useEffect(() => {
    els.current[index] = ref.current;
  }, [els, index]);

  // This sheet sliding up covers the one before it (scale and a deep veil, via motion values: no re-render).
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.2"] });
  const prevPinned = index > 0 && stacked[index - 1];
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (prevPinned) covers[index - 1].set(v);
  });
  useEffect(() => {
    if (index > 0 && !prevPinned) covers[index - 1].set(0);
  }, [covers, index, prevPinned]);

  const scale = useTransform(covers[index], [0, 1], [1, 0.96]);
  const veil = useTransform(covers[index], [0, 1], [0, 0.3]);

  return (
    <m.section
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      data-stack={pinned ? "" : undefined}
      className={`sheet relative rounded-card border border-line-strong bg-raised ${className ?? ""}`}
      style={{ zIndex: index + 1, "--lip": `${index * LIP}px`, scale: pinned ? scale : undefined } as unknown as CSSProperties}
    >
      {children}
      <m.span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-card bg-deep" style={{ opacity: veil }} />
    </m.section>
  );
}
