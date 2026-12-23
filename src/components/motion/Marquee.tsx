"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";

type Props = { items: { name: string; logo: string; w: number; h: number }[]; speed?: number; className?: string };

/** Looping client logos, each on a white tile (the originals are made for white). Visible Pause/Play (WCAG 2.2.2). Reduced motion: static wrapped list, button hidden. */
export function Marquee({ items, speed = 1, className }: Props) {
  const [paused, setPaused] = useState(false);
  const copy = (hidden: boolean) => (
    <ul
      className="marquee__copy flex items-center motion-safe:shrink-0 gap-x-6 gap-y-6 pr-6"
      aria-hidden={hidden || undefined}
    >
      {items.map((it) => (
        <li key={it.name} className="flex w-44 shrink-0 flex-col items-center gap-3">
          <span className="flex h-16 w-full items-center justify-center rounded-lg bg-white px-4">
            <Image src={it.logo} alt="" width={it.w} height={it.h} className="h-10 w-auto max-w-36 object-contain" />
          </span>
          <span className="min-h-10 text-center text-sm leading-5 text-muted">{it.name}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={className}>
      <div
        className="marquee"
        data-lenis-prevent=""
        data-paused={paused}
        style={{ "--marquee-speed": speed } as CSSProperties}
      >
        <div className="marquee__track" style={{ animationDuration: `${60 / speed}s` }}>
          {copy(false)}
          {copy(true)}
        </div>
      </div>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
        className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm text-ink motion-reduce:hidden"
      >
        {paused ? "Play" : "Pause"}
      </button>
    </div>
  );
}
