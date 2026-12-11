"use client";
import { type ReactNode } from "react";
import { BROKERAGE } from "@/lib/listings";
import { useSendForm, Honeypot } from "@/lib/sendForm";

/** Listing inquiry form. Emails the office via /api/contact. */
export default function LeadForm({ children, submitLabel, thanks, buttonClass = "btn", formName = "Listing inquiry" }: { children: ReactNode; submitLabel: string; thanks: string; buttonClass?: string; formName?: string }) {
  const f = useSendForm(formName);
  return (
    <form className="box form" onSubmit={f.onSubmit}>
      <Honeypot />
      {children}
      <button className={buttonClass} type="submit" disabled={f.sending || f.sent}>{f.sending ? "Sending…" : submitLabel}</button>
      {f.sent && <div className="ok">{thanks}</div>}
      {f.error && <p className="form-err" role="alert">Sorry, your message didn&apos;t go through. Please call us at <a href={BROKERAGE.phoneHref}>{BROKERAGE.phone}</a>.</p>}
    </form>
  );
}
