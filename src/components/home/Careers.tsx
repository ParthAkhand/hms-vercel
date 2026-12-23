import { Section } from "@/components/layout/Section";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { MagneticButton } from "@/components/motion/Magnetic";
import { Reveal } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { CAREERS } from "@/content/home";
import { PHOTOS } from "@/content/site";
import { PAD, WRAP } from "./wrap";

export function Careers() {
  const p = PHOTOS.TEAM;
  return (
    <Section id="careers" band className={PAD}>
      <div className={`${WRAP} grid items-center gap-12 md:grid-cols-12 md:gap-x-6`}>
        <RevealImage
          src={p.src}
          alt={p.alt}
          width={p.width}
          height={p.height}
          sizes="(min-width: 768px) 58vw, 100vw"
          className="aspect-[6/5] rounded-card md:col-span-7"
        />
        <Reveal className="md:col-span-4 md:col-start-9">
          <h2>{CAREERS.heading}</h2>
          <p className="mt-6 text-muted md:text-lg">
            {CAREERS.text} {CAREERS.confirm ? <ConfirmTag /> : null}
          </p>
          <div className="mt-8">
            <MagneticButton href="/careers" variant="secondary">
              {CAREERS.action}
            </MagneticButton>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
