import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Reveal, revealItem } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { PHOTOS } from "@/content/site";
import { BUYERS, PARTS, SHOW_PLACEHOLDERS } from "@/content/services";
import { Sheet, SheetStack } from "./SheetStack";

const list = "mt-2 md:columns-2 md:gap-x-8 [&>li]:break-inside-avoid [&>li]:py-0.5";

function Pair({ ask, deliver }: { ask: string; deliver: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        [PARTS.ask, ask],
        [PARTS.deliver, deliver],
      ].map(([l, t]) => (
        <div key={l}>
          <p className="text-sm text-muted">{l}</p>
          <p className="mt-1 rounded-[12px] border border-line-strong bg-raised px-4 py-2">{t}</p>
        </div>
      ))}
    </div>
  );
}

export function BuyerParts() {
  return (
    <div className="mx-auto w-full max-w-site px-5 py-20 md:px-10 md:py-28">
      <SheetStack count={BUYERS.length}>
        <div className="grid gap-6">
          {BUYERS.map((b, i) => {
            const photo = PHOTOS[b.photo];
            return (
              <Sheet key={b.id} index={i} id={b.id}>
                <div className="grid gap-10 p-6 md:p-10 lg:grid-cols-12 lg:gap-x-8 lg:p-8">
                  <Reveal className="lg:col-span-5">
                    <h2 id={`${b.id}-title`} className="text-2xl">
                      {b.name}
                    </h2>
                    <h3 className="mt-4 text-base text-muted">{PARTS.who}</h3>
                    <p className="mt-1 max-w-md text-lg">{b.who}</p>
                    <RevealImage
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      sizes="(min-width: 1024px) 480px, (min-width: 768px) 80vw, 100vw"
                      className="mt-5 aspect-video rounded-card md:aspect-[3/2] lg:aspect-video"
                    />
                  </Reveal>
                  <Reveal className="grid content-start gap-5 lg:col-span-7">
                    {SHOW_PLACEHOLDERS ? (
                      <div {...revealItem(0)}>
                        <h3 className="text-xl">
                          {PARTS.pairs} <ConfirmTag />
                        </h3>
                        <div className="mt-3 grid gap-3">
                          {b.pairs.map((p) => (
                            <Pair key={p.ask} {...p} />
                          ))}
                        </div>
                      </div>
                    ) : null}
                    <div {...revealItem(1)}>
                      <h3 className="text-xl">
                        {PARTS.services} <ConfirmTag />
                      </h3>
                      <ul className={list}>
                        {b.services.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div {...revealItem(2)}>
                      <h3 className="text-xl">{PARTS.products}</h3>
                      <ul className={list}>
                        {b.products.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                </div>
              </Sheet>
            );
          })}
        </div>
      </SheetStack>
    </div>
  );
}
