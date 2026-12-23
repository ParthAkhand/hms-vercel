import Link from "next/link";
import { Section } from "@/components/layout/Section";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { SERVE } from "@/content/home";
import { ServeList } from "./ServeList";
import { PAD, WRAP } from "./wrap";

const Arrow = () => (
  <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden="true" className="serve-arrow shrink-0">
    <path d="M5 16h21M18 7l9 9-9 9" />
  </svg>
);

export function WhoWeServe() {
  return (
    <Section id="serve" band className={PAD}>
      <div className={WRAP}>
        <Reveal>
          <h2>{SERVE.heading}</h2>
        </Reveal>
        <Reveal className="mt-12 md:mt-16">
          <ServeList>
            {SERVE.buyers.map((b, i) => (
              <li key={b.id} {...revealItem(i)} className="border-t border-line last:border-b">
                <Link
                  href={`/services?buyer=${b.id}#${b.id}`}
                  className="serve-row group grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-6 md:py-8"
                >
                  <span className="text-xl">{b.name}</span>
                  <Arrow />
                  <span className="col-span-2 max-w-2xl text-muted md:col-span-1">{b.who}</span>
                </Link>
              </li>
            ))}
          </ServeList>
        </Reveal>
      </div>
    </Section>
  );
}
