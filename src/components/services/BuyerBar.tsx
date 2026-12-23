"use client";
import { m } from "framer-motion";
import { useEffect, useRef } from "react";
import { useLenis } from "@/components/motion/SmoothScroll";
import { SERVE, type BuyerId } from "@/content/home";
import { BAR } from "@/content/services";
import { spring } from "@/lib/motion";
import { BUYER_IDS, useBuyer } from "./BuyerProvider";

const OPTIONS: { id: BuyerId | null; name: string }[] = [{ id: null, name: BAR.all }, ...SERVE.buyers];

export function BuyerBar() {
  const { buyer, setBuyer } = useBuyer();
  const lenis = useLenis();
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the active button visible inside the horizontal scroller (never moves the page).
  useEffect(() => {
    const box = scroller.current;
    const btn = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !btn) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ left: btn.offsetLeft - (box.clientWidth - btn.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, [buyer]);

  const choose = (id: BuyerId | null) => {
    setBuyer(id);
    // The URL carries the choice, so a reload keeps it. Other params (?scheme) stay.
    const url = new URL(location.href);
    if (id) url.searchParams.set("buyer", id);
    else url.searchParams.delete("buyer");
    url.hash = id ?? "";
    history.replaceState(null, "", url);
    if (!id) return;
    // Inside the catalogue the click is there to re-sort it, so the page stays put.
    const cat = document.getElementById("catalogue")?.getBoundingClientRect();
    if (cat && cat.top < innerHeight / 2 && cat.bottom > innerHeight / 2) return;
    const stack = document.getElementById(id)?.parentElement;
    if (!stack) return;
    // A pinned sheet reports its stuck position, so aim at the stack and add the sheet's in-flow offset.
    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    const below = Array.from(stack.children)
      .slice(0, BUYER_IDS.indexOf(id))
      .reduce((y, el) => y + (el as HTMLElement).offsetHeight + gap, 0);
    // Both paths honour html's scroll-padding-top, the only anchor offset.
    if (lenis) lenis.scrollTo(stack, { offset: below, duration: 1.1 });
    else {
      stack.scrollIntoView({ block: "start" });
      window.scrollBy(0, below);
    }
  };

  return (
    <nav
      aria-label={BAR.label}
      className="sticky top-[var(--header-h)] z-30 h-[var(--bar-h)] border-b border-line bg-deep"
    >
      <div className="mx-auto h-full w-full max-w-site md:px-10">
        <div
          ref={scroller}
          data-lenis-prevent=""
          className="flex h-full snap-x items-center gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {OPTIONS.map((o) => {
            const on = o.id === buyer;
            return (
              <button
                key={o.id ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => choose(o.id)}
                className="group relative inline-flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-full border border-line-strong px-4 text-sm text-ink aria-pressed:border-transparent aria-pressed:text-accent-ink focus-visible:outline-offset-[-3px] md:px-5 md:text-base"
              >
                {on ? (
                  <m.span
                    layoutId="buyer-pill"
                    aria-hidden="true"
                    // The focus ring sits on the pill: a ring on the button is hidden under it.
                    className="absolute -inset-px rounded-full bg-accent group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:-outline-offset-4 group-focus-visible:outline-accent-ink"
                    transition={spring.layout}
                  />
                ) : null}
                <span className="relative">{o.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
