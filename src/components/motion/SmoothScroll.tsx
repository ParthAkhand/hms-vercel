"use client";
import Lenis from "lenis";
import { cancelFrame, frame } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

// Tiny external store so any client component can read the instance without a provider wrapper.
let current: Lenis | null = null;
const listeners = new Set<() => void>();
const publish = (l: Lenis | null) => {
  current = l;
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
/** The live Lenis instance, or null (reduced motion, coarse pointer, not yet mounted). */
export const useLenis = () => useSyncExternalStore(subscribe, () => current, () => null);

export function SmoothScroll() {
  const lenis = useLenis();
  const path = usePathname();

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    let instance: Lenis | null = null;
    let update: ((d: { timestamp: number }) => void) | null = null;

    const destroy = () => {
      if (update) cancelFrame(update as never);
      instance?.destroy();
      instance = null;
      update = null;
      publish(null);
    };
    const create = () => {
      if (instance || reduce.matches || coarse.matches) return;
      instance = new Lenis({ lerp: 0.1, wheelMultiplier: 1, autoRaf: false, anchors: false });
      update = (d) => instance?.raf(d.timestamp);
      frame.update(update as never, true);
      publish(instance);
    };
    const onChange = () => {
      destroy();
      create();
    };
    create();
    reduce.addEventListener("change", onChange);
    coarse.addEventListener("change", onChange);

    // Anchor links jump through Lenis, which applies html's scroll-padding-top (header + bar).
    const onClick = (e: MouseEvent) => {
      if (!instance || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]');
      if (!a || a.getAttribute("aria-disabled") === "true") return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || url.hash.length < 2) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      instance.scrollTo(target, { duration: 1.1 });
      history.pushState(null, "", url.hash);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      reduce.removeEventListener("change", onChange);
      coarse.removeEventListener("change", onChange);
      destroy();
    };
  }, []);

  // New route: back to the top, unless the URL carries a hash.
  useEffect(() => {
    if (lenis && !location.hash) lenis.scrollTo(0, { immediate: true });
  }, [path, lenis]);

  return null;
}
