import { NextResponse } from "next/server";

/**
 * Website form → email to the office, sent with Resend from forms.charlotterealtygrp.com.
 * Env vars (Vercel): RESEND_API_KEY (sending-only key), FORM_TO, FORM_FROM.
 */
export const runtime = "nodejs";

type Body = { form?: string; page?: string; fields?: [string, string][]; email?: string; name?: string; trap?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Light per-instance rate limit: 5 submissions per IP per 10 minutes.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

export async function POST(req: Request) {
  let b: Body;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  // Bots that fill the hidden field get a fake success.
  if (b.trap) return NextResponse.json({ ok: true });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many messages. Please call us instead." }, { status: 429 });

  const fields = (Array.isArray(b.fields) ? b.fields : []).slice(0, 25).map(([k, v]) => [clip(k, 80), clip(v, 4000)] as [string, string]);
  const email = clip(b.email, 200);
  if (!fields.length || (email && !EMAIL.test(email))) return NextResponse.json({ ok: false }, { status: 400 });

  const key = process.env.RESEND_API_KEY, to = process.env.FORM_TO, from = process.env.FORM_FROM;
  if (!key || !to || !from) {
    console.error("[contact] missing RESEND_API_KEY / FORM_TO / FORM_FROM");
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const form = clip(b.form, 60) || "Website form";
  const name = clip(b.name, 120);
  const page = clip(b.page, 500);
  const rows = fields.map(([k, v]) =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6e0cf;color:#5f6a57;font-size:13px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e6e0cf;color:#1d2a18;font-size:15px;white-space:pre-wrap">${esc(v)}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px">
<h2 style="color:#24401f;margin:0 0 4px">${esc(form)}</h2>
<p style="color:#5f6a57;margin:0 0 16px;font-size:13px">New message from the Charlotte Realty Group website${name ? ` · ${esc(name)}` : ""}</p>
<table style="border-collapse:collapse;width:100%">${rows}</table>
${page ? `<p style="color:#8a8f80;font-size:12px;margin-top:16px">Sent from: ${esc(page)}</p>` : ""}
${email ? `<p style="color:#8a8f80;font-size:12px">Reply to this email to answer ${esc(name || "them")} directly.</p>` : ""}
</div>`;
  const text = fields.map(([k, v]) => `${k}: ${v}`).join("\n") + (page ? `\n\nSent from: ${page}` : "");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [to],
      subject: `${form}${name ? `: ${name}` : ""}`,
      html, text,
      ...(email ? { reply_to: email } : {}),
    }),
  });
  if (!res.ok) {
    console.error("[contact] resend error", res.status, await res.text());
    return NextResponse.json({ ok: false }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
