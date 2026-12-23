"use client";
import { useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { SERVE } from "@/content/home";
import { CONTACT } from "@/content/site";

const SCRIPT_URL = process.env.NEXT_PUBLIC_CONTACT_SCRIPT_URL ?? process.env.NEXT_PUBLIC_CAREERS_SCRIPT_URL;
const field = "mt-2 block min-h-12 w-full rounded-card border border-line-strong bg-bg px-4 text-base text-ink placeholder:text-muted";
const label = "block text-sm text-muted";

export function ContactForm() {
  const id = useId();
  const from = useSearchParams().get("from") ?? "";
  const [state, setState] = useState<"idle" | "sending" | "done" | "mailto" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const err: Record<string, string> = {};
    if (!get("name")) err.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email"))) err.email = "Enter a valid email address.";
    if (get("phone") && !/^[+\d][\d\s-]{6,}$/.test(get("phone"))) err.phone = "Enter a valid phone number, or leave it empty.";
    if (get("message").length < 10) err.message = "Tell us a little about what you need.";
    setErrors(err);
    if (Object.keys(err).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    const data = {
      name: get("name"), organisation: get("organisation"), buyer: get("buyer"), city: get("city"),
      email: get("email"), phone: get("phone"), message: get("message"), website: get("website"), from,
    };
    if (!SCRIPT_URL) {
      const lines = Object.entries(data).filter(([k, v]) => v && k !== "website").map(([k, v]) => `${k}: ${v}`);
      window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Enquiry from the website")}&body=${encodeURIComponent(lines.join("\n"))}`;
      setState("mailto");
      return;
    }
    setState("sending");
    try {
      // text/plain avoids a CORS preflight, which Apps Script cannot answer.
      const res = await fetch(SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ form: "contact", ...data }) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error);
      setState("done");
    } catch (x) {
      setMessage(x instanceof Error && x.message ? x.message : `Could not send. Please call ${CONTACT.phone} or email ${CONTACT.email}.`);
      setState("error");
    }
  }

  if (state === "done" || state === "mailto") {
    return (
      <div role="status" className="rounded-card border border-line-strong bg-raised p-8">
        <p className="text-xl text-ink">{state === "done" ? "Thank you. We have your message." : "Your email app should now be open."}</p>
        <p className="mt-3 text-muted">
          {state === "done" ? "We will get back to you soon." : `Press send to ${CONTACT.email}. If nothing opened, write to us at that address.`}
        </p>
      </div>
    );
  }

  const bad = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${id}-${k}` : undefined });
  const msg = (k: string) => (errors[k] ? <span id={`${id}-${k}`} className="mt-1 block text-sm text-danger">{errors[k]}</span> : null);

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 rounded-card border border-line bg-raised p-6 md:grid-cols-2 md:p-10">
      <div>
        <label className={label}>Full name *<input name="name" autoComplete="name" className={field} {...bad("name")} /></label>
        {msg("name")}
      </div>
      <label className={label}>Organisation<input name="organisation" autoComplete="organization" className={field} /></label>
      <label className={label}>
        Who you are
        <select name="buyer" defaultValue="" className={field}>
          <option value="">Choose</option>
          {SERVE.buyers.map((b) => <option key={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className={label}>City<input name="city" autoComplete="address-level2" className={field} /></label>
      <div>
        <label className={label}>Email *<input name="email" type="email" autoComplete="email" className={field} {...bad("email")} /></label>
        {msg("email")}
      </div>
      <div>
        <label className={label}>Phone<input name="phone" type="tel" autoComplete="tel" className={field} {...bad("phone")} /></label>
        {msg("phone")}
      </div>
      <div className="md:col-span-2">
        <label className={label}>
          How can we help? *
          <textarea name="message" rows={5} maxLength={1500} className={`${field} py-3`} {...bad("message")} />
        </label>
        {msg("message")}
      </div>
      {/* Honeypot: people never see it, bots fill it. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="md:col-span-2">
        <button type="submit" disabled={state === "sending"} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-8 text-base font-medium text-accent-ink disabled:opacity-60 sm:w-auto">
          {state === "sending" ? "Sending…" : "Send message"}
        </button>
        <p className="mt-4 text-sm text-muted">We use your details only to reply to this enquiry. <a href="/privacy" className="underline">Privacy</a></p>
        {state === "error" ? <p role="alert" className="mt-4 text-danger">{message}</p> : null}
      </div>
    </form>
  );
}
