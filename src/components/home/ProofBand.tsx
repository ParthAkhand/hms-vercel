import { Section } from "@/components/layout/Section";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Marquee } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { CLIENTS, CLIENTS_CONFIRM } from "@/content/clients";
import { PROOF } from "@/content/home";
import { PAD, WRAP } from "./wrap";

/** Proof band: the 27 client names on a marquee. The counters live in the hero stage. */
export function ProofBand() {
  return (
    <Section id="proof" band className={`border-y border-line ${PAD}`}>
      <div className={WRAP}>
        <Reveal className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2>{PROOF.heading}</h2>
          {CLIENTS_CONFIRM ? <ConfirmTag /> : null}
        </Reveal>
        <Reveal className="mt-10" delay={0.12}>
          <Marquee items={CLIENTS} />
        </Reveal>
      </div>
    </Section>
  );
}
