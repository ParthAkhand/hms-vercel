"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApplyForm } from "./ApplyForm";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { CAREERS_COPY, EXPERIENCE, FUNCTIONS, LOCATIONS, ROLES } from "@/content/careers";

const input = "min-h-12 w-full rounded-full border border-line-strong bg-raised px-5 text-base text-ink placeholder:text-muted";
const select = "mt-2 min-h-12 w-full rounded-lg border border-line-strong bg-raised px-4 font-[inherit] text-base text-ink";

/** Hero search, filters and the job list. Filters live in the URL (?q, loc, fn, exp) so a view can be shared. */
export function JobSearch() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [sheet, setSheet] = useState(false);
  const loc = sp.get("loc") ?? "";
  const fn = sp.get("fn") ?? "";
  const exp = sp.get("exp") ?? "";

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    const s = p.toString();
    router.replace(s ? `${path}?${s}` : path, { scroll: false });
  };
  const clear = () => {
    setQ("");
    router.replace(path, { scroll: false });
  };

  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [sheet]);

  const needle = q.trim().toLowerCase();
  const list = ROLES.filter(
    (x) =>
      (!needle || `${x.title} ${x.fn} ${x.city ?? ""}`.toLowerCase().includes(needle)) &&
      // A role with no listed city can be filled anywhere, so it stays in every location view.
      (!loc || x.city === loc || x.city === null) &&
      (!fn || x.fn === fn) &&
      (!exp || !x.exp.length || x.exp.includes(exp as (typeof EXPERIENCE)[number])),
  );
  const active = Boolean(q || loc || fn || exp);

  const group = (name: string, key: string, value: string, placeholder: string, options: readonly string[]) => (
    <label className="mt-5 block text-sm text-muted first:mt-0">
      {name}
      <select value={value} onChange={(e) => set(key, e.target.value)} className={select}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <div className="border-b border-line bg-bg py-14 md:py-20" data-ground="band">
        <div className="mx-auto w-full max-w-site px-5 md:px-10">
          <h1 className="max-w-4xl">{CAREERS_COPY.h1}</h1>
          <p className="mt-6 max-w-xl text-lg text-muted md:text-xl">{CAREERS_COPY.lead}</p>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-10 max-w-4xl">
            <input
              type="search"
              aria-label="Search roles"
              placeholder="Search by role or keyword"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                set("q", e.target.value);
              }}
              className={input}
            />
          </form>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-site gap-10 px-5 py-12 md:grid-cols-[17rem_1fr] md:px-10 md:py-16">
        <button
          type="button"
          aria-expanded={sheet}
          aria-controls="filters"
          onClick={() => setSheet(true)}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-strong px-6 text-base text-ink md:hidden"
        >
          Filters{loc || fn || exp ? " (on)" : ""}
        </button>

        <aside
          id="filters"
          aria-label="Filters"
          className={`${sheet ? "fixed inset-x-0 bottom-0 z-[60] max-h-[85dvh] overflow-y-auto rounded-t-card border-t border-line-strong bg-deep p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]" : "hidden"} md:static md:block md:max-h-none md:rounded-none md:border-0 md:bg-transparent md:p-0`}
        >
          <div className="flex items-center justify-between md:hidden">
            <h2 className="text-xl">Filters</h2>
            <button type="button" onClick={() => setSheet(false)} className="min-h-11 px-3 text-ink underline underline-offset-4">
              Done
            </button>
          </div>
          <div className="md:rounded-card md:border md:border-line md:bg-raised md:p-6">
            <h2 className="hidden text-lg md:block">Refine results</h2>
            <div className="md:mt-5">
              {group("Department", "fn", fn, "Select department", FUNCTIONS)}
              {group("Experience", "exp", exp, "Select experience", EXPERIENCE)}
              {group("Location", "loc", loc, "Select location", LOCATIONS)}
            </div>
            {active ? (
              <button type="button" onClick={clear} className="mt-6 min-h-11 text-ink underline underline-offset-4">
                Clear all filters
              </button>
            ) : null}
          </div>
        </aside>

        <div>
          <p aria-live="polite" className="text-sm text-muted">
            {list.length} {list.length === 1 ? "role" : "roles"} <ConfirmTag />
          </p>
          {list.length ? (
            <ul className="mt-4 grid gap-4">
              {list.map((x) => (
                <li key={x.slug}>
                  <Link
                    href={`/careers/${x.slug}`}
                    className="block rounded-card border border-line bg-raised p-6 transition-colors hover:border-line-strong focus-visible:border-accent"
                  >
                    <h3 className="text-xl">{x.title}</h3>
                    <p className="mt-2 text-muted">
                      {x.open ? "Open application" : (x.city ?? "Location to be confirmed")} · {x.fn}{x.open || !x.exp.length ? "" : ` · ${x.exp.join(", ")}`}
                    </p>
                    {x.requirements[0] ? <p className="mt-3 text-ink">{x.requirements[0]}</p> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <p className="text-lg text-ink">No open role matches yet. Apply here and we will keep your profile for the next one.</p>
              <button type="button" onClick={clear} className="mb-6 mt-3 min-h-11 text-muted underline underline-offset-4">
                Clear all filters
              </button>
              <ApplyForm key={`${loc}|${fn}`} department={fn} location={loc} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
