import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Section } from "@/components/layout/Section";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { HOW, SHOW_PLACEHOLDERS } from "@/content/services";

/** Steps wait on the client (surface brief): the whole section stays out until SHOW_PLACEHOLDERS is off and real steps exist. */
export function HowWeWork() {
  if (!SHOW_PLACEHOLDERS) return null;
  return (
    <Section id="how" className="py-20 md:py-28">
      <div className="mx-auto w-full max-w-site px-5 md:px-10">
        <Reveal>
          <h2>{HOW.heading}</h2>
        </Reveal>
        <Reveal as="ol" className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3">
          {HOW.steps.map((s, i) => (
            <li
              key={s.title}
              {...revealItem(i)}
              className="flex min-h-40 flex-col justify-end gap-2 rounded-card border border-line-strong bg-raised p-6"
            >
              <h3 className="text-xl">{s.title}</h3>
              <p className="text-muted">{s.text}</p>
            </li>
          ))}
        </Reveal>
        <Reveal className="mt-6 text-muted" delay={0.12}>
          <p>
            Steps <ConfirmTag />
          </p>
        </Reveal>
      </div>
    </Section>
  );
}
