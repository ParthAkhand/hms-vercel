import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/careers/ApplyForm";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { ROLES, ROLE_BY_SLUG } from "@/content/careers";

type Props = { params: Promise<{ role: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => ROLES.map((r) => ({ role: r.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = ROLE_BY_SLUG[(await params).role];
  return r ? { title: `${r.title} | Careers | Human Matrix Group`, description: `${r.title}, ${r.city ?? "location to be confirmed"}. Apply online.` } : {};
}

export default async function RolePage({ params }: Props) {
  const r = ROLE_BY_SLUG[(await params).role];
  if (!r) notFound();
  return (
    <>
      <div className="mx-auto grid w-full max-w-site gap-12 px-5 py-14 md:grid-cols-[1fr_20rem] md:px-10 md:py-20">
        <div>
          <Link href="/careers" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4">
            All roles
          </Link>
          <h1 className="mt-4 text-3xl">{r.title}</h1>
          <p className="mt-6 text-lg text-muted">
            {r.open ? "Open application" : (r.city ?? "Location to be confirmed")} · {r.fn}{r.open ? "" : ` · ${r.exp.join(", ")}`} <ConfirmTag />
          </p>
          <h2 className="mt-12 text-xl">Requirements</h2>
          {r.requirements.length ? (
            <ul className="mt-4 list-disc space-y-2 pl-5 text-lg">
              {r.requirements.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-lg text-muted">Requirements to be confirmed.</p>
          )}
          <p className="mt-8 text-muted">{r.open ? "We hire for this field across our cities. Apply and we will write when a role opens." : "The full description follows once the team confirms this role."}</p>
        </div>
        <aside className="hidden md:block">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] rounded-card border border-line bg-raised p-6">
            <p className="text-lg">{r.title}</p>
            <a href="#apply" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-accent-ink">
              Apply
            </a>
          </div>
        </aside>
      </div>
      <section id="apply" className="border-t border-line py-16 md:py-24">
        <div className="mx-auto w-full max-w-3xl px-5 pb-20 md:px-10 md:pb-0">
          <h2>Apply for this role</h2>
          <div className="mt-10">
            <ApplyForm role={r.title} location={r.city} department={r.fn} />
          </div>
        </div>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-deep p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <a href="#apply" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent text-base font-medium text-accent-ink">
          Apply
        </a>
      </div>
    </>
  );
}
