import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { CAREERS_COPY } from "@/content/careers";
import { FOLDERS } from "@/content/gallery";
import { PILLARS } from "@/content/home";

const WRAP = "mx-auto w-full max-w-site px-5 md:px-10";

export function Culture() {
  const photos = ["celebrate", "training"].flatMap((id) => {
    const f = FOLDERS.find((x) => x.id === id)!;
    return f.items.slice(0, 3).map((i) => ({ ...i, alt: f.title }));
  });
  return (
    <>
      <Section band className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>Values we hire for</h2>
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {CAREERS_COPY.values.map((v) => (
              <li key={v.name} className="rounded-card border border-line bg-raised p-6">
                <h3 className="text-xl">{v.name}</h3>
                <p className="mt-3 text-muted">{v.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Section className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>Life at HMS</h2>
          <ul className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3">
            {photos.map((p) => (
              <li key={p.src} className="overflow-hidden rounded-card">
                <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(min-width: 768px) 33vw, 50vw" className="aspect-[4/3] w-full object-cover" />
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Section band className="py-20 md:py-28">
        <div className={WRAP}>
          <h2>Where you could work</h2>
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {PILLARS.items.map((p) => (
              <li key={p.name} className="rounded-card border border-line bg-raised p-6">
                <h3 className="text-xl">{p.name}</h3>
                <p className="mt-3 text-muted">{CAREERS_COPY.areas[p.name]}</p>
              </li>
            ))}
          </ul>
          <p className="mt-12 max-w-2xl text-lg text-muted">
            Veteran-led since 2011. Our Intensity comes from the leadership of Indian Army veterans.
          </p>
        </div>
      </Section>
    </>
  );
}
