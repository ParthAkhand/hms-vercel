import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Reveal } from "@/components/motion/Reveal";
import { MILESTONES, TIMELINE_HEADING } from "@/content/milestones";
import { SHOW_PLACEHOLDERS } from "@/content/services";
import { WRAP } from "@/components/home/wrap";
import { TimelineStage } from "./TimelineStage";

/**
 * Home timeline from milestones.ts (timeline.md variant A). The server markup is the plain list and is also the
 * accessible text; TimelineStage pins it over a three.js road scene when motion, screen height and WebGL allow.
 */
export function Timeline() {
  // Entries with no text yet are placeholders: drop them when SHOW_PLACEHOLDERS is off.
  const items = MILESTONES.filter((m) => m.text || SHOW_PLACEHOLDERS);
  const signs = items.map((m, i) => ({ label: m.year ? String(m.year) : String(i + 1).padStart(2, "0") }));
  return (
    <Section id="timeline">
      <TimelineStage signs={signs}>
        <div className={`tl-wrap ${WRAP}`}>
          <Reveal className="tl-head">
            <h2>{TIMELINE_HEADING}</h2>
          </Reveal>
          <ol className="tl-list mt-12 border-l border-line-strong">
            {items.map((m, i) => (
              <li key={m.id} className="tl-item relative grid gap-4 py-6 pl-6 md:grid-cols-12 md:gap-x-6 md:pl-10">
                <span aria-hidden="true" className="tl-dot absolute -left-[5px] top-9 size-2.5 rounded-full bg-accent" />
                <div className="tl-card relative grid gap-2 md:col-span-8 md:grid-cols-8 md:gap-x-6">
                  <span className="tl-count" aria-hidden="true">{String(i + 1).padStart(2, "0")} / {items.length}</span>
                  <p className="font-mono text-lg text-accent-text md:col-span-2">{m.year ?? <ConfirmTag />}</p>
                  <div className="md:col-span-6">
                    <h3 className="text-xl">{m.title}</h3>
                    <p className="mt-2 max-w-prose text-muted md:text-lg">
                      {m.text || <ConfirmTag />} {m.text && m.confirm ? <ConfirmTag /> : null}
                    </p>
                  </div>
                </div>
                <div className="tl-prints md:col-span-4">
                  {m.photos.map((ph, k) => (
                    <figure key={ph.src} className="tl-print">
                      <Image src={ph.src} alt={ph.alt} width={ph.width} height={ph.height} sizes={k ? "(min-width: 768px) 18rem, 50vw" : "(min-width: 768px) 36rem, 100vw"} />
                      {k === 0 && m.year ? <span className="tl-stamp" aria-hidden="true">{m.year}</span> : null}
                    </figure>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <div className="tl-route" aria-hidden="true">
            <i />
            {items.map((m, i) => (
              <b key={m.id} style={{ left: `${(i / Math.max(1, items.length - 1)) * 100}%` }} />
            ))}
          </div>
          <p className="tl-credit mt-8 text-xs text-muted">
            3D models: Poly by Google (CC BY 3.0) and Quaternius (CC0), via Poly Pizza. Backdrop photos: Wikimedia Commons (
            <a href="/models/LICENSES.md" className="pointer-events-auto underline">authors and licences</a>).
          </p>
        </div>
      </TimelineStage>
    </Section>
  );
}
