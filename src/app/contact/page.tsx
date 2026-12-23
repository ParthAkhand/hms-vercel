import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact/ContactForm";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { Section } from "@/components/layout/Section";
import { CONTACT, FOOTER } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact | Human Matrix Group",
  description: "Talk to Human Matrix Group about estate management, clean city operations and technology. Call, email or send an enquiry.",
};

const link = "inline-flex min-h-11 items-center text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent-text";

export default function ContactPage() {
  return (
    <Section band className="py-14 md:py-20">
      <div className="mx-auto grid w-full max-w-site gap-12 px-5 md:px-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h1>Talk to us</h1>
          <p className="mt-6 max-w-md text-lg text-muted md:text-xl">Tell us what you need. A person from our team will reply.</p>
          <address className="mt-10 space-y-3 not-italic text-muted">
            <p>Call<a href={CONTACT.phoneHref} className="block min-h-11 w-fit font-mono text-2xl text-accent-text">{CONTACT.phone}</a></p>
            <p>WhatsApp on the same number {CONTACT.whatsappConfirm ? <ConfirmTag /> : null}</p>
            <p>Email<br /><a href={CONTACT.emailHref} className={link}>{CONTACT.email}</a></p>
            <p>{FOOTER.address} {FOOTER.addressConfirm ? <ConfirmTag /> : null}<br /><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(FOOTER.address)}`} className={link}>Open in maps</a></p>
          </address>
        </div>
        <Suspense>
          <ContactForm />
        </Suspense>
      </div>
    </Section>
  );
}
