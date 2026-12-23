import { Section } from "@/components/layout/Section";
import { MagneticButton } from "@/components/motion/Magnetic";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { PILLARS } from "@/content/home";

/** Three type-led panels. Hover and keyboard focus raise the detail; stacked and always open on touch and below 1024. */
export function PillarPanels() {
  return (
    <Section id="pillars" className="py-20 md:py-28">
      <div className="mx-auto w-full max-w-site px-5 md:px-10">
        <Reveal>
          <h2>{PILLARS.heading}</h2>
        </Reveal>
        <Reveal className="panels mt-12 md:mt-16">
          {PILLARS.items.map((p, i) => (
            <div key={p.name} {...revealItem(i)}>
              <div className="panel h-full">
                <TiltCard className="rounded-card border border-line-strong bg-raised">
                  <div className="flex h-full min-h-[22rem] flex-col p-6 md:p-8">
                    <h3 className="text-xl">{p.name}</h3>
                    <p className="mt-2 text-sm text-accent-text">{p.count}</p>
                    <p className="mt-4 max-w-sm text-muted">{p.line}</p>
                    <div className="panel__detail mt-auto pt-8">
                      <ul className="grid gap-1 text-sm">
                        {p.items.slice(0, 4).map((it) => (
                          <li key={it}>{it}</li>
                        ))}
                      </ul>
                      <div className="-ml-4 mt-3">
                        <MagneticButton href={p.href} variant="ghost">
                          Open {p.name}
                        </MagneticButton>
                      </div>
                    </div>
                  </div>
                </TiltCard>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}
