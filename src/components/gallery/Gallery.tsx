"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { FOLDERS, OPEN, type GalleryItem } from "@/content/gallery";

type Shot = GalleryItem & { folder: string };
const total = new Set(FOLDERS.flatMap((x) => x.items.map((i) => i.src))).size;

function Grid({ shots, onOpen }: { shots: Shot[]; onOpen: (i: number) => void }) {
  const alt = (f: string) => `Human Matrix Group, ${FOLDERS.find((x) => x.id === f)?.title.toLowerCase()}`;
  return (
    <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4 [&>li]:break-inside-avoid">
      {shots.map((s, i) => (
        <li key={s.src}>
          <button
            type="button"
            onClick={() => onOpen(i)}
            aria-label={`View photo ${i + 1} of ${shots.length}`}
            className="group block w-full overflow-hidden rounded-card bg-deep"
          >
            <Image
              src={s.src}
              alt={alt(s.folder)}
              width={s.w}
              height={s.h}
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
              className="h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Lightbox({ shots, index, setIndex }: { shots: Shot[]; index: number | null; setIndex: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const step = useCallback((d: number) => setIndex(((index ?? 0) + d + shots.length) % shots.length), [index, shots.length, setIndex]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (index === null) return el.close();
    if (!el.open) el.showModal();
    const key = (e: KeyboardEvent) => (e.key === "ArrowRight" ? step(1) : e.key === "ArrowLeft" && step(-1));
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, step]);
  const s = index === null ? null : shots[index];
  const btn = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line-strong px-4 text-sm text-ink hover:text-accent-text";
  return (
    <dialog
      ref={ref}
      onClose={() => setIndex(null)}
      onClick={(e) => e.target === ref.current && setIndex(null)}
      aria-label="Photo viewer"
      className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/90"
    >
      {s && (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-4 md:p-8" onClick={(e) => e.target === e.currentTarget && setIndex(null)}>
          <Image src={s.src} alt="" width={s.w} height={s.h} sizes="100vw" priority className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain" />
          <div className="flex items-center gap-3">
            <button type="button" className={btn} onClick={() => step(-1)} aria-label="Previous photo">←</button>
            <span className="min-w-16 text-center text-sm text-muted">{(index ?? 0) + 1} / {shots.length}</span>
            <button type="button" className={btn} onClick={() => step(1)} aria-label="Next photo">→</button>
            <button type="button" className={btn} onClick={() => setIndex(null)}>Close</button>
          </div>
        </div>
      )}
    </dialog>
  );
}

export function Gallery() {
  const [folder, setFolder] = useState<string | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const f = FOLDERS.find((x) => x.id === folder);
  const shots: Shot[] = f ? f.items.map((i) => ({ ...i, folder: f.id })) : OPEN;

  const pick = (id: string | null) => {
    setFolder(id);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="py-16 md:py-24">
      <div ref={top} className="mx-auto w-full max-w-site scroll-mt-24 px-5 md:px-10">
        {f ? (
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <nav aria-label="Breadcrumb" className="text-sm text-muted">
                <button type="button" onClick={() => pick(null)} className="underline-offset-4 hover:text-accent-text hover:underline">Gallery</button>
                <span aria-hidden="true"> / </span>
                <span className="text-ink">{f.title}</span>
              </nav>
              <h2 className="mt-3">{f.title}</h2>
              <p className="mt-3 max-w-xl text-muted">{f.blurb} {f.items.length} photos.</p>
            </div>
            <button type="button" onClick={() => pick(null)} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm text-ink hover:text-accent-text">
              ← All folders
            </button>
          </div>
        ) : (
          <>
            <Reveal>
              <h2>Browse by folder</h2>
              <p className="mt-4 max-w-xl text-muted">{FOLDERS.length} folders, {total} photos. Open one to see the full set.</p>
            </Reveal>
            <Reveal as="ul" className="mt-10 grid grid-flow-dense grid-cols-2 gap-3 md:gap-4 lg:auto-rows-[15rem] lg:grid-cols-4">
              {FOLDERS.map((x, i) => {
                const c = x.items[x.cover - 1];
                const big = x.size === "feature";
                const span = big ? "col-span-2 lg:row-span-2" : x.size === "wide" ? "col-span-2" : "";
                return (
                  <li key={x.id} className={span} {...revealItem(i)}>
                    <button
                      type="button"
                      onClick={() => pick(x.id)}
                      className={`group relative block w-full overflow-hidden rounded-card bg-deep text-left lg:h-full ${x.size ? "aspect-[16/9]" : "aspect-[4/3]"} lg:aspect-auto`}
                    >
                      <Image
                        src={c.src}
                        alt=""
                        fill
                        sizes={big || x.size ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" aria-hidden="true" />
                      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 md:p-5">
                        <span className="font-mono text-sm text-white/80">{x.items.length} photos</span>
                        <h3 className="text-lg text-white md:text-xl">{x.title}</h3>
                        {x.size && <span className="hidden max-w-md text-sm text-white/80 md:block">{x.blurb}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </Reveal>
            <Reveal>
              <h2 className="mt-20 md:mt-28">Highlights</h2>
              <p className="mt-4 max-w-xl text-muted">A few frames from across the folders.</p>
            </Reveal>
            <div className="mt-10" />
          </>
        )}
        <Grid shots={shots} onOpen={setIndex} />
      </div>
      <Lightbox shots={shots} index={index} setIndex={setIndex} />
    </section>
  );
}
