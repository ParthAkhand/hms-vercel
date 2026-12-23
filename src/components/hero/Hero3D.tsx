"use client";
import { useMotionValueEvent } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { PILLARS } from "@/content/home";
import { useHero } from "./HeroDriver";
import { beatAt, SIDES, T3 } from "./timeline";

/** The DOM of the 3D stage. three.js loads on demand; on failure the SVG hero stays. */
export function Hero3D({ map }: { map: React.ReactNode }) {
  const { progress, pinned, setThreeD } = useHero();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(-1);
  useMotionValueEvent(progress, "change", (p) => setBeat(beatAt(p)));

  useEffect(() => {
    const hero = root.current?.closest<HTMLElement>(".hero");
    const frame = root.current?.parentElement;
    if (!pinned || !hero || !frame) return;
    let dispose: (() => void) | undefined;
    let gone = false;
    const fail = () => {
      hero.dataset.three = "off";
      setThreeD(false);
    };
    import("./scene")
      .then(({ createScene }) => createScene({ frame, mount: canvas.current!, labels: labels.current!, progress, onLost: fail }))
      .then((d) => {
        if (gone) return d();
        dispose = d;
        hero.dataset.three = "on";
        setThreeD(true);
        setBeat(beatAt(progress.get()));
      })
      .catch(fail);
    return () => {
      gone = true;
      dispose?.();
      delete hero.dataset.three;
      setThreeD(false);
    };
  }, [pinned, progress, setThreeD]);

  return (
    <div ref={root} className="hero-3d">
      <div ref={canvas} className="hero-3d-canvas" aria-hidden="true" />
      <div ref={labels} className="hero-3d-labels" aria-hidden="true">
        {map}
      </div>
      <ul className="hero-3d-services" aria-label="What we do">
        {PILLARS.items.map((pillar, i) => {
          const [count, unit] = pillar.count.split(" ");
          const words = pillar.name.split(" ");
          const step = (d: number) => ({ "--d": d }) as React.CSSProperties;
          return (
            <li key={pillar.name} data-side={SIDES[i]} data-on={beat === i ? "" : undefined}>
              <b className="s3-ghost" aria-hidden="true">
                {count}
              </b>
              <h2>
                {words.map((word, w) => (
                  <span key={word} className="s3-word">
                    <span style={step(1 + w)}>{word}</span>{" "}
                  </span>
                ))}
              </h2>
              <p className="s3-count" data-rise="" style={step(3)}>
                <i className="s3-rule" aria-hidden="true" />
                {count} {unit}
              </p>
              <p className="s3-line" data-rise="" style={step(4)}>
                {pillar.line}
              </p>
              <ul>
                {pillar.items.map((item, n) => (
                  <li key={item} data-rise="" style={step(5 + n)}>
                    <span style={{ "--n": n } as React.CSSProperties}>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <ol className="s3-rail" aria-hidden="true" data-on={beat >= 0 && beat < 3 ? "" : undefined}>
        {PILLARS.items.map((pillar, i) => (
          <li key={pillar.name} data-now={beat === i ? "" : undefined} style={{ "--a": T3.starts[i], "--b": T3.starts[i + 1] } as React.CSSProperties}>
            <i />
            {pillar.name}
          </li>
        ))}
      </ol>
    </div>
  );
}
