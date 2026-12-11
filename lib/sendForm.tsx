"use client";
import { useState, type FormEvent } from "react";

/** Collects every filled field in a form as [label, value] pairs (label from <label>, aria-label or placeholder). */
function collect(form: HTMLFormElement): { fields: [string, string][]; email: string; name: string; trap: string } {
  const fields: [string, string][] = [];
  let email = "", name = "", trap = "";
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea").forEach((el) => {
    const v = el.value.trim();
    if (el.name === "company_website") { trap = v; return; } // honeypot
    if (!v) return;
    const label =
      (el.labels?.[0]?.textContent ?? "").trim() ||
      el.getAttribute("aria-label") ||
      el.getAttribute("placeholder")?.replace(/\s*\*$/, "") ||
      el.name || "Field";
    fields.push([label, v]);
    if (!email && (el as HTMLInputElement).type === "email") email = v;
    if (!name && /name/i.test(label)) name = v;
  });
  return { fields, email, name, trap };
}

/** Shared submit handler for all site forms. Posts to /api/contact, which emails the office via Resend. */
export function useSendForm(formName: string) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      const data = collect(e.currentTarget);
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: formName, page: window.location.href, ...data }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  };
  return { state, sent: state === "sent", sending: state === "sending", error: state === "error", onSubmit, reset: () => setState("idle") };
}

/** Hidden field bots fill in and people never see. */
export const Honeypot = () => (
  <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
);
