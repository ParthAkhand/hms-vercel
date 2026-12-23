import { CONFIRM_LABEL } from "@/content/site";

/** Marks an item that waits on the client. Real text, DM Mono, dotted underline. */
export function ConfirmTag({ className }: { className?: string }) {
  return (
    <span
      className={`text-xs font-medium text-accent-text underline decoration-dotted underline-offset-4 ${className ?? ""}`}
    >
      {CONFIRM_LABEL}
    </span>
  );
}
