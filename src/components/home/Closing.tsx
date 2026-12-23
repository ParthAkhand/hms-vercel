import { Section } from "@/components/layout/Section";
import { ConfirmTag } from "@/components/layout/ConfirmTag";
import { MagneticButton } from "@/components/motion/Magnetic";
import { Reveal } from "@/components/motion/Reveal";
import { CLOSING } from "@/content/home";
import { CTA, CONTACT } from "@/content/site";
import { PAD, WRAP } from "./wrap";

const link = "underline decoration-line-strong underline-offset-4 hover:decoration-accent-text";

export function Closing() {
  return (
    <Section id="contact" className={PAD}>
      <Reveal className={WRAP}>
        <h2>{CLOSING.heading}</h2>
        <p className="mt-8 max-w-2xl text-lg text-muted">
          Call
          <a href={CONTACT.phoneHref} className={`mt-2 block min-h-11 w-fit font-mono text-2xl text-accent-text ${link}`}>
            {CONTACT.phone}
          </a>
          <span className="mt-2 block">
            Message us on WhatsApp {CONTACT.whatsappConfirm ? <ConfirmTag /> : null} or email{" "}
            <a href={CONTACT.emailHref} className={`inline-flex min-h-11 items-center text-ink ${link}`}>
              {CONTACT.email}
            </a>
            .
          </span>
        </p>
        <div className="mt-10 w-full sm:w-auto">
          <MagneticButton href="/contact?from=/" variant="primary">
            {CTA.talk}
          </MagneticButton>
        </div>
      </Reveal>
    </Section>
  );
}
