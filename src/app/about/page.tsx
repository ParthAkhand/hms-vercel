import type { Metadata } from "next";
import Image from "next/image";
import { Leadership } from "@/components/about/Leadership";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Section } from "@/components/layout/Section";
import { AWARDS, AWARDS_CONFIRM } from "@/content/awards";
import { CAREERS_COPY } from "@/content/careers";
import { COUNTERS } from "@/content/site";

export const metadata: Metadata = {
  title: "About | Human Matrix Group",
  description: "Veteran-led since 2011. Estate management, clean city operations and technology, and the leadership team behind them.",
};

const WRAP = "mx-auto w-full max-w-site px-5 md:px-10";
const GROUP = [
  { name: "Human Matrix Securite", line: "Estate management and clean city operations, founded in Indore in 2011." },
  { name: "Apricity Digital Labs", line: "Our technology arm: software for waste management and facilities, including Matrix Track 2.0." },
  { name: "Solaris Resource Recovery and Recycling", line: "A joint venture with JKCL Ltd. that builds Material Recovery Facilities for dry waste. Its first semi-automatic MRF is in Indore." },
];

export default function AboutPage() {
  return (
    <>
      <Section band className="py-14 md:py-20">
        <div className={WRAP}>
          <h1 className="max-w-4xl">Led by veterans. Run by specialists.</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted md:text-xl">
            Human Matrix was founded in Indore in 2011 by Captain Sunpreet Singh, an Indian Army veteran. We run estates, clean city operations and the technology that keeps both measurable.
          </p>
          <ul className="mt-12 flex flex-wrap gap-x-12 gap-y-6">
            {COUNTERS.items.map((c) => (
              <li key={c.label}>
                <span className="block font-mono text-4xl text-accent-text">{c.value}</span>
                <span className="text-muted">{c.label}</span>
              </li>
            ))}
          </ul>
          {COUNTERS.confirm ? <p className="mt-4 text-sm text-muted">Figures <ConfirmTag /></p> : null}
        </div>
      </Section>

      <Section className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>What we stand for</h2>
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {CAREERS_COPY.values.map((v) => (
              <li key={v.name} className="rounded-card border border-line bg-raised p-6">
                <h3 className="text-xl">{v.name}</h3>
                <p className="mt-3 text-muted">{v.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section band className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>Our leadership</h2>
          <p className="mt-6 max-w-xl text-lg text-muted">Select a person to read more.</p>
          <Leadership />
        </div>
      </Section>

      <Section className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>The group</h2>
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {GROUP.map((g) => (
              <li key={g.name} className="rounded-card border border-line bg-raised p-6">
                <h3 className="text-xl">{g.name}</h3>
                <p className="mt-3 text-muted">{g.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section band className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>Recognition {AWARDS_CONFIRM ? <ConfirmTag /> : null}</h2>
          <ul className="mt-12 grid gap-4 md:grid-cols-2">
            {AWARDS.map((a) => (
              <li key={a.title} className="flex items-center gap-5 rounded-card border border-line bg-raised p-6">
                {a.image ? (
                  <Image src={a.image} alt="" width={80} height={80} sizes="80px" className="size-20 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="grid size-20 shrink-0 place-items-center rounded-lg bg-line/40 text-award" aria-hidden>
                    <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4v1a3 3 0 0 0 4 2.8M16 6h4v1a3 3 0 0 1-4 2.8M12 13v4M8 20h8M10 17h4v3h-4z" />
                    </svg>
                  </span>
                )}
                <div>
                  <p className="text-lg">{a.title}</p>
                  {a.detail ? <p className="mt-1 text-muted">{a.detail}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
