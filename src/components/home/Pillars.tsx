import { Section } from "@/components/layout/Section";
import { MagneticButton } from "@/components/motion/Magnetic";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { TiltCard } from "@/components/motion/TiltCard";
import { PILLARS } from "@/content/home";
import { PHOTOS } from "@/content/site";
import { PAD, WRAP } from "./wrap";

export function Pillars() {
  return (
    <Section id="pillars" className={PAD}>
      <div className={WRAP}>
        <Reveal>
          <h2>{PILLARS.heading}</h2>
        </Reveal>
        <Reveal className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-3">
          {PILLARS.items.map((p, i) => {
            const photo = PHOTOS[p.photo];
            return (
              <div key={p.name} {...revealItem(i)}>
                <TiltCard className="flex flex-col rounded-card border border-line-strong bg-raised">
                  <RevealImage
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes="(min-width: 1024px) 400px, (min-width: 768px) 90vw, 100vw"
                    parallax
                    className="aspect-[16/9] md:aspect-[4/3]"
                  />
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="text-xl">{p.name}</h3>
                    <p className="font-mono text-sm text-accent-text">{p.count}</p>
                    <ul className="grid gap-1 text-muted">
                      {p.items.slice(0, 5).map((it) => (
                        <li key={it} className="border-t border-line py-2 first:border-t-0">
                          {it}
                        </li>
                      ))}
                    </ul>
                    <div className="-ml-4 mt-auto pt-2">
                      <MagneticButton href={p.href} variant="ghost">
                        Open {p.name}
                      </MagneticButton>
                    </div>
                  </div>
                </TiltCard>
              </div>
            );
          })}
        </Reveal>
      </div>
    </Section>
  );
}
