import "./hero.css";
import Image from "next/image";
import { Words } from "@/components/motion/Words";
import { MagneticButton } from "@/components/motion/Magnetic";
import { CTA } from "@/content/site";
import { HERO_COPY } from "@/content/hero";
import { Hero3D } from "./Hero3D";
import { HeroCounters } from "./HeroCounters";
import { HeroDriver } from "./HeroDriver";
import { CityChips, MapPoster } from "./MapPoster";
import { NetworkMap } from "./NetworkMap";

/**
 * Home hero + proof stage (SPEC-v2 section 6). Server component; the client parts are the driver and the counters.
 * With motion, a three.js stage (Hero3D) replaces the two graphics. Otherwise the brand mark and map are plain vectors. Without motion it is two plain bands: the mark, then the map.
 * The mark is the logo file itself: object-fit crops off the wordmark (hero.css).
 */
export function HeroStage() {
  return (
    <HeroDriver>
      <div className="hero-frame">
        <Hero3D map={<NetworkMap />} />
        <div className="hero-s1">
          <Words as="h1" text={HERO_COPY.h1} className="hero-h1" />
          <p className="hero-lead">{HERO_COPY.lead}</p>
          <div className="hero-actions">
            <MagneticButton href="/contact?from=/" variant="primary">
              {CTA.talk}
            </MagneticButton>
            <MagneticButton href="/services" variant="secondary">
              {CTA.services}
            </MagneticButton>
          </div>
        </div>

        <div className="hero-shield">
          <div className="hero-glow" aria-hidden="true">
            <i />
            <i />
          </div>
          <div className="hero-plate">
            <Image src="/brand/logo-horizontal-dark.svg" alt="" width={780} height={131} unoptimized loading="eager" className="hero-logo" />
          </div>
        </div>

        <div className="hero-s2">
          <h2 className="hero-s2-title">{HERO_COPY.proof}</h2>
          <HeroCounters />
          <CityChips />
        </div>

        <div className="hero-map">
          <div className="hero-plate">
            <MapPoster />
          </div>
        </div>
      </div>
    </HeroDriver>
  );
}
