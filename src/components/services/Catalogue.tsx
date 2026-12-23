import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Section } from "@/components/layout/Section";
import { CATALOGUE, PILLAR_GROUPS } from "@/content/catalogue";
import { CATALOGUE_COPY } from "@/content/services";

export function Catalogue() {
  return (
    <Section id="catalogue" band className="py-20 md:py-28">
      <div className="mx-auto w-full max-w-site px-5 md:px-10">
        <div data-reveal="">
          <h2 id="catalogue-title">{CATALOGUE_COPY.heading}</h2>
        </div>
        <div className="mt-10 grid gap-14 md:mt-14 md:gap-20">
          {PILLAR_GROUPS.map((g) => {
            const cells = CATALOGUE.filter((c) => c.pillar === g.id);
            return (
              <section key={g.id} aria-labelledby={`cat-${g.id}`} className="grid gap-6 lg:grid-cols-[15rem_1fr] lg:gap-10">
                <div className="cat-label">
                  <h3 id={`cat-${g.id}`} className="text-xl">
                    {g.name}
                  </h3>
                  <p className="mt-2 text-sm text-muted">
                    {cells.length} {g.unit}
                  </p>
                </div>
                <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {cells.map((c) => (
                    <li
                      key={c.slug}
                      className="flex flex-col gap-2 rounded-[12px] border border-line-strong bg-raised p-4"
                    >
                      <span className="text-base text-ink">{c.name}</span>
                      {c.note ? (
                        <span className="text-sm text-muted">
                          {c.note} {c.confirm ? <ConfirmTag /> : null}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
