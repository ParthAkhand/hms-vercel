import type { Metadata } from "next";
import { Gallery } from "@/components/gallery/Gallery";
import { Section } from "@/components/layout/Section";
import { Words } from "@/components/motion/Words";

export const metadata: Metadata = { title: "Gallery | Human Matrix Group", description: "Photos from our estates, cleaner cities, ceremonies, training sessions and team celebrations." };

export default function GalleryPage() {
  return (
    <>
      <Section band className="py-20 md:py-28">
        <div className="mx-auto w-full max-w-site px-5 md:px-10">
          <Words as="h1" text="Our work, in pictures" className="max-w-4xl" />
          <p className="mt-8 max-w-xl text-lg text-muted md:text-xl">
            People, places and programmes from the field. Open a folder or browse the highlights.
          </p>
        </div>
      </Section>
      <Gallery />
    </>
  );
}
