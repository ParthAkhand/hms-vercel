import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Section } from "@/components/layout/Section";
import { CountUp } from "@/components/motion/CountUp";
import { Marquee } from "@/components/motion/Marquee";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { CITIES } from "@/content/cities";
import { CLIENTS, CLIENTS_CONFIRM } from "@/content/clients";
import { SERVICES_PROOF } from "@/content/services";
import { COUNTERS } from "@/content/site";

export function ServicesProof() {
  return (
    <Section id="proof" band className="border-y border-line py-20 md:py-28">
      <div className="mx-auto w-full max-w-site px-5 md:px-10">
        <Reveal className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2>{SERVICES_PROOF.heading}</h2>
          {COUNTERS.confirm ? <ConfirmTag /> : null}
        </Reveal>
        <Reveal as="ul" className="mt-12 grid gap-8 md:mt-16 md:grid-cols-3">
          {COUNTERS.items.map((c, i) => (
            <li key={c.label} {...revealItem(i)} className="border-t border-line-strong pt-5">
              <CountUp value={c.value} className="text-2xl text-award" />
              <p className="mt-2 text-muted">{c.label}</p>
            </li>
          ))}
        </Reveal>
        <Reveal className="mt-16 md:mt-20">
          <Marquee items={CLIENTS} />
          {CLIENTS_CONFIRM ? <ConfirmTag className="mt-2 inline-block" /> : null}
        </Reveal>
        <Reveal className="mt-16 md:mt-20">
          <h3 className="text-xl">{SERVICES_PROOF.cities}</h3>
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-lg">
            {CITIES.map((c) => (
              <li key={c.name}>{c.name}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
