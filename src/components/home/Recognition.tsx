import { Section } from "@/components/layout/Section";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { AWARDS, AWARDS_CONFIRM } from "@/content/awards";
import { RECOGNITION } from "@/content/home";
import { PHOTOS } from "@/content/site";
import { PAD, WRAP } from "./wrap";

export function Recognition() {
  return (
    <Section id="recognition" className={PAD}>
      <div className={`${WRAP} grid gap-12 md:grid-cols-12 md:gap-x-6`}>
        <div className="grid grid-cols-2 gap-4 md:col-span-5 md:grid-cols-1">
          {(["PRCA", "SAMMAN"] as const).map((k) => (
            <RevealImage
              key={k}
              src={PHOTOS[k].src}
              alt={PHOTOS[k].alt}
              width={PHOTOS[k].width}
              height={PHOTOS[k].height}
              sizes="(min-width: 768px) 40vw, 50vw"
              className="aspect-[4/5] rounded-card md:aspect-[3/2]"
            />
          ))}
        </div>
        <div className="md:col-span-6 md:col-start-7">
          <Reveal>
            <h2>{RECOGNITION.heading}</h2>
            {AWARDS_CONFIRM ? <ConfirmTag className="mt-4 inline-block" /> : null}
          </Reveal>
          <Reveal as="ul" className="mt-10">
            {AWARDS.map((a, i) => (
              <li key={a.title} {...revealItem(i)} className="border-t border-line py-5 last:border-b">
                <p className="text-lg text-award md:text-xl">{a.title}</p>
                {a.detail ? <p className="mt-1 text-muted">{a.detail}</p> : null}
              </li>
            ))}
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
