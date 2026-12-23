import type { CSSProperties, ElementType } from "react";

type Props = { text: string; as?: ElementType; className?: string; delay?: number };

/** Word-by-word rise. Real text in the HTML; the keyframe runs without JS. */
export function Words({ text, as: Tag = "h2", className, delay = 0 }: Props) {
  const words = text.split(" ");
  return (
    <Tag className={`words ${className ?? ""}`} style={{ "--word-delay": `${delay}s` } as CSSProperties}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="word-mask">
            <span className="word" style={{ "--i": i } as CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
