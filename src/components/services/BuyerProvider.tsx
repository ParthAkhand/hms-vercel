"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { BuyerId } from "@/content/home";

export const BUYER_IDS: readonly BuyerId[] = ["cities", "companies", "campuses", "homes"];

type Ctx = { buyer: BuyerId | null; setBuyer: (b: BuyerId | null) => void };
const BuyerCtx = createContext<Ctx>({ buyer: null, setBuyer: () => {} });
export const useBuyer = () => useContext(BuyerCtx);

/** The buyer (null = All) follows the part in view until the visitor chooses one (bar click or ?buyer=). */
export function BuyerProvider({ children }: { children: ReactNode }) {
  const [buyer, setSpied] = useState<BuyerId | null>(null);
  const chosen = useRef(false);
  const setBuyer = useCallback((b: BuyerId | null) => {
    chosen.current = true;
    setSpied(b);
  }, []);
  const inView = useRef(new Set<BuyerId>());

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("buyer");
    const hit = BUYER_IDS.find((id) => id === q);
    if (hit) setBuyer(hit);
  }, [setBuyer]);

  // Spy: a part crossing the middle of the viewport becomes the buyer. Stacked sheets overlap, so the last one wins.
  useEffect(() => {
    const seen = inView.current;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id as BuyerId;
          if (e.isIntersecting) seen.add(id);
          else seen.delete(id);
        }
        const last = [...BUYER_IDS].reverse().find((id) => seen.has(id));
        if (last && !chosen.current) setSpied(last);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    BUYER_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const value = useMemo(() => ({ buyer, setBuyer }), [buyer, setBuyer]);
  return <BuyerCtx.Provider value={value}>{children}</BuyerCtx.Provider>;
}
