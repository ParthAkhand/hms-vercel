import type { Metadata } from "next";
import { Section } from "@/components/layout/Section";
import { MagneticButton } from "@/components/motion/Magnetic";
import { CTA } from "@/content/site";

export const metadata: Metadata = { title: "Page not found | Human Matrix Group" };

export default function NotFound() {
  return (
    <Section band className="py-24 md:py-32">
      <div className="mx-auto w-full max-w-site px-5 md:px-10">
        <h1>This page does not exist.</h1>
        <p className="mt-6 max-w-xl text-lg text-muted">The link may be old or mistyped. Try the home page or our services.</p>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <MagneticButton href="/" variant="primary">
            Go to home
          </MagneticButton>
          <MagneticButton href="/services" variant="ghost">
            {CTA.services}
          </MagneticButton>
        </div>
      </div>
    </Section>
  );
}
