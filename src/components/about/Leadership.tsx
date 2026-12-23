"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { PEOPLE, type Person } from "@/content/people";

const LEVELS = [1, 2, 3] as const;

function Avatar({ p, size }: { p: Person; size: number }) {
  if (p.photo) {
    return <Image src={p.photo} alt="" width={size} height={size} className="aspect-square w-full object-cover" />;
  }
  const initials = p.name.split(" ").filter((w) => /^[A-Z]/.test(w) && !["Captain", "Colonel"].includes(w)).map((w) => w[0]).slice(0, 2).join("");
  return <div aria-hidden className="grid aspect-square w-full place-items-center bg-raised2 text-3xl text-muted">{initials}</div>;
}

export function Leadership() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Person | null>(null);

  const show = (p: Person) => {
    setOpen(p);
    ref.current?.showModal();
  };

  return (
    <>
      <div className="mt-14 flex flex-col gap-10 md:gap-14">
        {LEVELS.map((lvl, i) => (
          <div key={lvl} className="relative">
            {i > 0 && <span aria-hidden className="absolute -top-10 left-1/2 hidden h-10 w-px bg-line-strong md:-top-14 md:block md:h-14" />}
            <ul className="flex flex-wrap justify-center gap-4 md:gap-6">
              {PEOPLE.filter((p) => p.level === lvl).map((p) => (
                <li key={p.id} className="w-[calc(50%-0.5rem)] md:w-64">
                  <button
                    type="button"
                    onClick={() => show(p)}
                    aria-haspopup="dialog"
                    className="group block min-h-11 w-full overflow-hidden rounded-card border border-line bg-raised text-left transition hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <Avatar p={p} size={400} />
                    <span className="block p-4">
                      <span className="block text-lg leading-tight">{p.name}</span>
                      <span className="mt-1 block text-sm text-muted">{p.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <dialog
        ref={ref}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        aria-labelledby="person-name"
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-card border border-line bg-bg p-0 text-ink backdrop:bg-black/70 md:m-auto md:max-w-2xl md:rounded-card"
      >
        {open && (
          <div className="grid gap-6 p-6 md:grid-cols-[12rem_1fr] md:p-8">
            <div className="w-40 overflow-hidden rounded-card md:w-full"><Avatar p={open} size={400} /></div>
            <div>
              <h2 id="person-name" className="text-2xl">{open.name}</h2>
              <p className="mt-2 text-muted">{open.title}</p>
              {open.about?.map((t) => <p key={t} className="mt-4">{t}</p>)}
              <a
                href={open.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 hover:border-accent"
              >
                LinkedIn<span className="sr-only"> profile of {open.name} (opens in a new tab)</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-raised"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
