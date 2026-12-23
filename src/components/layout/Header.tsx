"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MagneticButton } from "@/components/motion/Magnetic";
import { CTA, NAV, type NavItem } from "@/content/site";
import { Logo } from "./Logo";

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  const cls = "inline-flex min-h-11 items-center px-3 text-base md:px-2 lg:px-3 text-ink hover:text-accent-text aria-[current=page]:text-accent-text";
  if (item.disabled) {
    return (
      <a href="#" aria-disabled="true" onClick={(e) => e.preventDefault()} className={cls}>
        {item.label}
      </a>
    );
  }
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} onClick={onNavigate} className={cls}>
      {item.label}
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-menu-open", open);
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-deep">
      <div className="mx-auto flex h-[var(--header-h)] max-w-site items-center justify-between gap-6 px-5 md:px-8">
        <Link href="/" aria-label="Human Matrix Group, home" className="flex shrink-0 items-center">
          <Logo className="h-8 w-auto md:h-9" />
        </Link>
        <nav aria-label="Primary" className="hidden items-center md:flex lg:gap-2">
          {NAV.map((n) => (
            <NavLink key={n.label} item={n} active={!n.disabled && path.startsWith(n.href)} onNavigate={() => setOpen(false)} />
          ))}
          <MagneticButton href={`/contact?from=${path}`} variant="primary" className="ml-3 whitespace-nowrap max-lg:px-5">
            {CTA.talk}
          </MagneticButton>
        </nav>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line-strong px-4 text-sm text-ink md:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        hidden={!open}
        className="border-t border-line bg-deep px-5 pb-6 pt-3 md:hidden"
      >
        <ul className="flex flex-col">
          {NAV.map((n) => (
            <li key={n.label}>
              <NavLink item={n} active={!n.disabled && path.startsWith(n.href)} onNavigate={() => setOpen(false)} />
            </li>
          ))}
        </ul>
        {/* Same-page link: the path does not change, so close the menu here. */}
        <div className="mt-4" onClick={() => setOpen(false)}>
          <MagneticButton href={`/contact?from=${path}`} variant="primary" className="w-full">
            {CTA.talk}
          </MagneticButton>
        </div>
      </nav>
    </header>
  );
}
