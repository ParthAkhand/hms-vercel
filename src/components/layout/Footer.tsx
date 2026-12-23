import Link from "next/link";
import { CONTACT, FOOTER, NAV } from "@/content/site";
import { ConfirmTag } from "./ConfirmTag";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-line bg-deep text-ink">
      <div className="mx-auto grid max-w-site gap-10 px-5 py-14 md:grid-cols-[1.2fr_1fr_1fr] md:px-8">
        <div>
          <Logo className="h-9 w-auto" />
          <p className="mt-6 max-w-sm text-sm text-muted">
            {FOOTER.entity} {FOOTER.entityConfirm ? <ConfirmTag /> : null}
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.label}>
                {n.disabled ? (
                  <a role="link" aria-disabled="true" className="inline-flex min-h-11 items-center text-ink">
                    {n.label}
                  </a>
                ) : (
                  <Link href={n.href} className="inline-flex min-h-11 items-center text-ink hover:text-accent-text">
                    {n.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <address className="space-y-2 text-sm not-italic text-muted">
          <p>
            {FOOTER.address} {FOOTER.addressConfirm ? <ConfirmTag /> : null}
          </p>
          <p>
            <a href={CONTACT.phoneHref} className="inline-flex min-h-11 items-center font-mono text-ink hover:text-accent-text">
              {CONTACT.phone}
            </a>
          </p>
          <p>
            <a href={CONTACT.emailHref} className="inline-flex min-h-11 items-center text-ink hover:text-accent-text">
              {CONTACT.email}
            </a>
          </p>
        </address>
      </div>
      <p className="mx-auto max-w-site border-t border-line px-5 py-6 text-sm text-muted md:px-8">
        {FOOTER.note} <Link href="/privacy" className="underline">Privacy</Link>
      </p>
    </footer>
  );
}
