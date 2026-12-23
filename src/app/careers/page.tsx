import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplyForm } from "@/components/careers/ApplyForm";
import { Culture } from "@/components/careers/Culture";
import { JobSearch } from "@/components/careers/JobSearch";
import { Section } from "@/components/layout/Section";
import { CAREERS_COPY } from "@/content/careers";

export const metadata: Metadata = {
  title: "Careers | Human Matrix Group",
  description: "Roles in estate management, clean city operations, technology and more across India. Search by role or city and apply online.",
};

export default function CareersPage() {
  return (
    <>
      <Suspense>
        <JobSearch />
      </Suspense>
      <Culture />
      <Section id="interest" className="py-20 md:py-28">
        <div className="mx-auto w-full max-w-3xl px-5 md:px-10">
          <h2>{CAREERS_COPY.interest}</h2>
          <p className="mb-10 mt-6 text-lg text-muted">{CAREERS_COPY.interestLead}</p>
          <ApplyForm />
        </div>
      </Section>
    </>
  );
}
