"use client";
import { useId, useState, type FormEvent } from "react";
import { CONTACT } from "@/content/site";
import { EXPERIENCE, FUNCTIONS, LOCATIONS, ROLES } from "@/content/careers";

const SCRIPT_URL = process.env.NEXT_PUBLIC_CAREERS_SCRIPT_URL;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT = ["pdf", "doc", "docx"];
const GENERAL = "General interest";

const field = "mt-2 block min-h-12 w-full rounded-card border border-line-strong bg-bg px-4 text-base text-ink placeholder:text-muted";
const label = "block text-sm text-muted";
const legend = "text-sm text-accent-text";

const toBase64 = (f: File) =>
  new Promise<string>((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(",")[1] ?? "");
    fr.onerror = () => no(fr.error);
    fr.readAsDataURL(f);
  });

type Props = { role?: string; location?: string | null; department?: string };

/** Application form. Prefill `role`, `location` or `department` from where the visitor came from. */
export function ApplyForm({ role, location, department }: Props) {
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "done" | "mailto" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [fileName, setFileName] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const file = fd.get("resume") as File | null;
    const hasFile = Boolean(file && file.size);
    const err: Record<string, string> = {};
    if (!get("name")) err.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email"))) err.email = "Enter a valid email address.";
    if (!/^[+\d][\d\s-]{6,}$/.test(get("phone"))) err.phone = "Enter a phone number.";
    if (!get("department")) err.department = "Pick an area.";
    if (!get("experience")) err.experience = "Pick your experience.";
    if (hasFile) {
      if (!EXT.includes(file!.name.split(".").pop()!.toLowerCase())) err.resume = "Use a PDF or Word file.";
      else if (file!.size > MAX_BYTES) err.resume = "File is too large (max 5 MB).";
    } else if (SCRIPT_URL && role) err.resume = "Attach your resume.";
    setErrors(err);
    if (Object.keys(err).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    const data = {
      name: get("name"), email: get("email"), phone: get("phone"), city: get("city"), location: get("location"),
      department: get("department"), role: get("role") || GENERAL, experience: get("experience"),
      qualification: get("qualification"), linkedin: get("linkedin"), website: get("website"),
    };

    if (!SCRIPT_URL) {
      // No script deployed yet: hand the answers to the visitor's email app. A file cannot be attached this way.
      const lines = Object.entries(data).filter(([k, v]) => v && k !== "website").map(([k, v]) => `${k}: ${v}`);
      const subject = `Application: ${data.role} (${data.department})`;
      window.location.href = `mailto:${CONTACT.hrEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n") + "\n\n(Please attach your resume to this email.)")}`;
      setState("mailto");
      return;
    }

    setState("sending");
    try {
      const body = { form: "career", ...data, resume: hasFile ? { name: file!.name, type: file!.type, data: await toBase64(file!) } : null };
      // text/plain keeps this a "simple" request, so the browser sends no CORS preflight (Apps Script cannot answer one).
      const res = await fetch(SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error);
      setState("done");
    } catch (x) {
      setMessage(x instanceof Error && x.message ? x.message : `Could not send. Please try again, or email ${CONTACT.hrEmail}.`);
      setState("error");
    }
  }

  if (state === "done" || state === "mailto") {
    return (
      <div role="status" className="rounded-card border border-line-strong bg-raised p-8">
        <p className="text-xl text-ink">{state === "done" ? "Thank you. We have your application." : "Your email app should now be open."}</p>
        <p className="mt-3 text-muted">
          {state === "done"
            ? "Our HR team will write to you when there is a fit."
            : `Attach your resume and press send to ${CONTACT.hrEmail}. If nothing opened, write to us at that address.`}
        </p>
      </div>
    );
  }

  const bad = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${id}-${k}` : undefined });
  const msg = (k: string) =>
    errors[k] ? (
      <span id={`${id}-${k}`} className="mt-1 block text-sm text-danger">
        {errors[k]}
      </span>
    ) : null;

  return (
    <form onSubmit={submit} noValidate className="grid gap-x-6 gap-y-6 rounded-card border border-line bg-raised p-6 md:grid-cols-2 md:p-10">
      <p className={`${legend} md:col-span-2`}>1. About you</p>
      <div>
        <label className={label}>
          Full name *
          <input name="name" autoComplete="name" className={field} {...bad("name")} />
        </label>
        {msg("name")}
      </div>
      <div>
        <label className={label}>
          Email *
          <input name="email" type="email" autoComplete="email" className={field} {...bad("email")} />
        </label>
        {msg("email")}
      </div>
      <div>
        <label className={label}>
          Phone *
          <input name="phone" type="tel" autoComplete="tel" className={field} {...bad("phone")} />
        </label>
        {msg("phone")}
      </div>
      <label className={label}>
        Current city
        <input name="city" autoComplete="address-level2" className={field} />
      </label>

      <p className={`${legend} mt-4 md:col-span-2`}>2. What you are looking for</p>
      <div>
        <label className={label}>
          Interested in *
          <select name="department" defaultValue={department ?? ""} className={field} {...bad("department")}>
            <option value="" disabled>
              Choose an area
            </option>
            {FUNCTIONS.map((f) => (
              <option key={f}>{f}</option>
            ))}
            <option>Not sure yet</option>
          </select>
        </label>
        {msg("department")}
      </div>
      <label className={label}>
        Preferred location
        <select name="location" defaultValue={location ?? ""} className={field}>
          <option value="">Any location</option>
          {LOCATIONS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <label className={`${label} md:col-span-2`}>
        Role or field
        <select name="role" defaultValue={role ?? GENERAL} className={field}>
          <option>{GENERAL}</option>
          {ROLES.map((x) => (
            <option key={x.slug}>{x.title}</option>
          ))}
        </select>
      </label>

      <p className={`${legend} mt-4 md:col-span-2`}>3. Your background</p>
      <div>
        <label className={label}>
          Experience *
          <select name="experience" defaultValue="" className={field} {...bad("experience")}>
            <option value="" disabled>
              Choose
            </option>
            {EXPERIENCE.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {msg("experience")}
      </div>
      <label className={label}>
        Highest qualification
        <input name="qualification" placeholder="For example: B.Com, Diploma, MBA" className={field} />
      </label>
      <label className={`${label} md:col-span-2`}>
        LinkedIn profile (optional)
        <input name="linkedin" type="url" inputMode="url" placeholder="https://www.linkedin.com/in/…" className={field} />
      </label>
      <div className="md:col-span-2">
        <label className="mt-1 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-card border border-dashed border-line-strong bg-bg p-5 text-center text-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <span className="text-base">{fileName || `Upload your resume${role ? " *" : " (optional)"}`}</span>
          <span className="text-sm text-muted">PDF or Word, up to 5 MB</span>
          <input
            name="resume"
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            className="sr-only"
            {...bad("resume")}
          />
        </label>
        {msg("resume")}
      </div>
      {/* Honeypot: people never see it, bots fill it. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-8 text-base font-medium text-accent-ink disabled:opacity-60 sm:w-auto"
        >
          {state === "sending" ? "Sending…" : "Send application"}
        </button>
        <p className="mt-4 text-sm text-muted">
          Your details go to our HR team ({CONTACT.hrEmail}) and are used only to consider your application.
        </p>
        {state === "error" ? (
          <p role="alert" className="mt-4 text-danger">
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
