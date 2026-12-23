import { Section } from "@/components/layout/Section";
import { Words } from "@/components/motion/Words";
import { SERVICES_HERO } from "@/content/services";

export function ServicesHero() {
  return (
    <Section band className="relative overflow-hidden py-20 md:py-28">
      <span className="svc-glow svc-glow--a" aria-hidden="true" />
      <span className="svc-glow svc-glow--b" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-site px-5 md:px-10">
        <Words as="h1" text={SERVICES_HERO.h1} className="max-w-4xl" />
        <p className="mt-8 max-w-xl text-lg text-muted md:text-xl">{SERVICES_HERO.lead}</p>
      </div>
    </Section>
  );
}
