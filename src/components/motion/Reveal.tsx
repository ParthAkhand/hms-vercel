import type { CSSProperties, ElementType, ReactNode } from "react";

type Props = { as?: ElementType; className?: string; children: ReactNode; delay?: number };

/** Section lift-in. Children may opt into the stagger with `{...revealItem(n)}`. */
export function Reveal({ as: Tag = "div", className, children, delay }: Props) {
  const style = delay ? ({ "--reveal-delay": `${delay}s` } as CSSProperties) : undefined;
  return (
    <Tag data-reveal="" className={className} style={style}>
      {children}
    </Tag>
  );
}

export const revealItem = (i: number) => ({ "data-reveal-item": "", style: { "--i": i } as CSSProperties });
