import type { ReactNode } from "react";

type Props = { id?: string; band?: boolean; className?: string; children: ReactNode };

/** Page section. `band` puts it on the deep ground. */
export function Section({ id, band, className, children }: Props) {
  return (
    <section
      id={id}
      data-ground={band ? "band" : undefined}
      className={`${band ? "bg-bg text-ink" : ""} ${className ?? ""}`}
    >
      {children}
    </section>
  );
}
