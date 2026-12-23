import type { Metadata } from "next";
import { Section } from "@/components/layout/Section";
import { CONTACT } from "@/content/site";

export const metadata: Metadata = { title: "Privacy | Human Matrix Group", description: "How Human Matrix Group uses the details you send through this website." };

// Draft: plain description of what the forms do today. Legal review before launch.
export default function PrivacyPage() {
  return (
    <Section band className="py-14 md:py-20">
      <div className="mx-auto w-full max-w-3xl px-5 md:px-10">
        <h1>Privacy</h1>
        <div className="mt-8 space-y-5 text-lg text-muted">
          <p>This website collects personal details only when you send us a form: the contact form and the careers application.</p>
          <p>The contact form asks for your name, email, optional phone, organisation and city, and your message. We use them only to reply to you.</p>
          <p>The careers form asks for your name, email, phone, city, background and an optional resume. Our HR team uses them only to consider your application.</p>
          <p>Forms are stored in a private Google Sheet and, for resumes, a private Google Drive folder, and a copy is emailed to our team. We do not sell your details or use them for advertising.</p>
          <p>To ask us to see or delete what you sent, write to <a href={CONTACT.emailHref} className="text-ink underline">{CONTACT.email}</a>.</p>
        </div>
      </div>
    </Section>
  );
}
