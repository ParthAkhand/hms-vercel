"use client";
import { m } from "framer-motion";
import Link from "next/link";
import { usePointerFollow } from "./usePointerFollow";

type WrapProps = { children: React.ReactNode; className?: string };

/** Wraps any control: it leans up to 6px toward the pointer and tilts up to 4deg (pointer: fine only). */
export function Magnetic({ children, className }: WrapProps) {
  const p = usePointerFollow({ shift: 6, tilt: 4 });
  return (
    <span className={`inline-block ${className ?? ""}`} style={{ perspective: 600 }}>
      <m.div
        ref={p.ref}
        onPointerMove={p.onPointerMove}
        onPointerLeave={p.onPointerLeave}
        style={{ x: p.x, y: p.y, rotateX: p.rotateX, rotateY: p.rotateY }}
      >
        {children}
      </m.div>
    </span>
  );
}

type ButtonProps = {
  href?: string;
  onClick?: () => void;
  variant: "primary" | "secondary" | "ghost";
  external?: boolean;
  className?: string;
  children: React.ReactNode;
};

const base =
  "group relative motion-safe:transition-transform motion-safe:duration-[var(--dur-fast)] motion-safe:ease-[var(--ease)] motion-safe:active:scale-[0.97] inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-full px-7 text-base font-medium no-underline";
const variants = {
  primary: "bg-accent text-accent-ink",
  secondary: "btn-secondary",
  ghost: "text-ink underline decoration-line-strong underline-offset-4",
} as const;

export function MagneticButton({ href, onClick, variant, external, className, children }: ButtonProps) {
  const p = usePointerFollow({ shift: 6, tilt: 4 });
  const cls = `${base} ${variants[variant]} ${className ?? ""}`;
  const inner = (
    <>
      <m.span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-20 -mt-20 h-40 w-40 rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          x: p.hx,
          y: p.hy,
          background: "radial-gradient(closest-side, rgb(var(--c-ink) / 0.18), transparent)",
        }}
      />
      <span className="relative">{children}</span>
    </>
  );
  const disabled = href === "#";
  let control: React.ReactNode;
  if (href && external) {
    control = (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {inner}
      </a>
    );
  } else if (href) {
    control = disabled ? (
      <a href="#" aria-disabled="true" onClick={(e) => e.preventDefault()} className={cls}>
        {inner}
      </a>
    ) : (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  } else {
    control = (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  }
  return (
    <span className="inline-block" style={{ perspective: 600 }}>
      <m.div
        ref={p.ref}
        onPointerMove={p.onPointerMove}
        onPointerLeave={p.onPointerLeave}
        style={{ x: p.x, y: p.y, rotateX: p.rotateX, rotateY: p.rotateY }}
      >
        {control}
      </m.div>
    </span>
  );
}
