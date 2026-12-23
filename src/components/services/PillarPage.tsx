import Link from "next/link";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Photo } from "@/components/layout/Photo";
import { Section } from "@/components/layout/Section";
import { MagneticButton } from "@/components/motion/Magnetic";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { Words } from "@/components/motion/Words";
import { CLOSING } from "@/content/home";
import { APRICITY, PILLAR_PAGES, rowsOf, WASTE_TO_ART, type PillarPage as Page } from "@/content/pillars";
import { CONTACT, CTA } from "@/content/site";

const WRAP = "mx-auto w-full max-w-site px-5 md:px-10";
const link = "underline decoration-line-strong underline-offset-4 hover:decoration-accent-text";

export function PillarPage({ page }: { page: Page }) {
  const rows = rowsOf(page);
  const isTech = page.id === "te";
  const others = PILLAR_PAGES.filter((p) => p.slug !== page.slug);
  return (
    <>
      <Section band className="relative overflow-hidden py-20 md:py-28">
        <div className={`${WRAP} grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]`}>
          <div>
            <Link href="/services" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4">
              All services
            </Link>
            <Words as="h1" text={page.h1} className="mt-4 max-w-3xl" />
            <p className="mt-8 max-w-xl text-lg text-muted md:text-xl">{page.lead}</p>
            <div className="mt-10 w-full sm:w-auto">
              <MagneticButton href={`/contact?from=/services/${page.slug}`} variant="primary">
                {CTA.talk}
              </MagneticButton>
            </div>
          </div>
          <div className="overflow-hidden rounded-card">
            <Photo k={page.photo} sizes="(min-width: 1024px) 560px, 100vw" priority className="aspect-[4/3] w-full" />
          </div>
        </div>
      </Section>

      <Section className="py-20 md:py-28">
        <div className={WRAP}>
          {page.groups.map((g) => (
            <div key={g.heading} className="mb-16 last:mb-0">
              <Reveal>
                <h2>{g.heading}</h2>
              </Reveal>
              <Reveal className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {rows.slice(g.from - 1, g.to).map((c, i) => (
                  <div key={c.slug} {...revealItem(i)}>
                    <div className="h-full rounded-card border border-line-strong bg-raised p-6">
                      <p className="font-mono text-sm text-accent-text">{c.code}</p>
                      <h3 className="mt-2 text-lg">{c.name}</h3>
                      {c.note ? (
                        <p className="mt-3 text-muted">
                          {c.note} {c.confirm ? <ConfirmTag /> : null}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </Reveal>
            </div>
          ))}
        </div>
      </Section>

      {page.id === "wm" ? (
        <Section band className="py-20 md:py-28">
          <Reveal className={`${WRAP} grid items-center gap-10 lg:grid-cols-2`}>
            <div>
              <h2>{WASTE_TO_ART.heading}</h2>
              <p className="mt-6 max-w-xl text-lg text-muted">{WASTE_TO_ART.text}</p>
              <p className="mt-4 text-muted">
                Full story and photos to follow <ConfirmTag />
              </p>
              <Link href="/gallery" className={`mt-6 inline-flex min-h-11 items-center ${link}`}>
                {WASTE_TO_ART.more}
              </Link>
            </div>
            <div className="overflow-hidden rounded-card">
              <Photo k={WASTE_TO_ART.photo} sizes="(min-width: 1024px) 560px, 100vw" className="aspect-[16/9] w-full" />
            </div>
          </Reveal>
        </Section>
      ) : null}

      {isTech ? (
        <Section band className="py-20 md:py-28">
          <Reveal className={WRAP}>
            <h2>{APRICITY.name}</h2>
            <p className="mt-6 max-w-2xl text-lg text-muted">{APRICITY.text}</p>
            <p className="mt-4 text-muted">
              Link to the Apricity site <ConfirmTag />
            </p>
          </Reveal>
        </Section>
      ) : null}

      <Section className="py-16 md:py-20">
        <div className={WRAP}>
          <h2 className="text-2xl">More from Human Matrix Group</h2>
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/services/${o.slug}`} className={`inline-flex min-h-11 items-center text-lg ${link}`}>
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="border-t border-line py-20 md:py-28">
        <Reveal className={WRAP}>
          <h2>{CLOSING.heading}</h2>
          <p className="mt-8 max-w-2xl text-lg text-muted">
            Call
            <a href={CONTACT.phoneHref} className={`mt-2 block min-h-11 w-fit text-2xl text-accent-text ${link}`}>
              {CONTACT.phone}
            </a>
          </p>
          <div className="mt-10 w-full sm:w-auto">
            <MagneticButton href={`/contact?from=/services/${page.slug}`} variant="primary">
              {CTA.talk}
            </MagneticButton>
          </div>
        </Reveal>
      </Section>
    </>
  );
}
