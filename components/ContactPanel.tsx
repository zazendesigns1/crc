"use client";
import { BROKERAGE } from "@/lib/listings";
import { useSendForm, Honeypot } from "@/lib/sendForm";

/** Shared green contact form (overlay, Contact page, home closing section). Emails the office via /api/contact. */
export default function ContactPanel({
  headingTag = "h2",
  heading = "Thinking about buying or selling?",
  sub,
}: { headingTag?: "h1" | "h2"; heading?: string; sub?: React.ReactNode }) {
  const f = useSendForm("Get in touch");
  const H = headingTag;
  if (f.sent)
    return (
      <div className="cov-sent">
        <H>Thanks, we&apos;ll be in touch soon.</H>
        <p>Your message is on its way to our office. We usually reply within one business day.</p>
      </div>
    );
  return (
    <>
      <H>{heading}</H>
      <p className="cov-sub">
        {sub ?? <>Whether you&apos;re considering a purchase, preparing to sell or exploring what comes next, we&apos;d like to hear about your plans. Fill out the form or call <a href={BROKERAGE.phoneHref}>{BROKERAGE.phone}</a>.</>}
      </p>
      <form className="cov-form" onSubmit={f.onSubmit}>
        <Honeypot />
        <div className="cov-row">
          <input aria-label="Your name" placeholder="Your name *" required autoComplete="name" />
          <input aria-label="Phone number" placeholder="Phone number" type="tel" autoComplete="tel" />
        </div>
        <input aria-label="Your email" placeholder="Your email *" type="email" required autoComplete="email" />
        <div className="cov-row">
          <select aria-label="I'm interested in" defaultValue="">
            <option value="" disabled>I&apos;m interested in…</option>
            <option>Buying</option><option>Selling</option><option>Equestrian property</option><option>Land and acreage</option><option>Investment property</option><option>A 1031 exchange or transition</option><option>Something else</option>
          </select>
          <input aria-label="Town or area" placeholder="Town or area" />
        </div>
        <textarea aria-label="Message" placeholder="Tell us a little about what you're looking for" rows={4} />
        <p className="cov-consent">By sending your message, you agree that {BROKERAGE.name} may call or text you about your inquiry. Consent is not a condition of buying any property, goods or services.</p>
        {f.error && <p className="form-err" role="alert">Sorry, your message didn&apos;t go through. Please call us at <a href={BROKERAGE.phoneHref}>{BROKERAGE.phone}</a>.</p>}
        <button type="submit" className="cov-send" disabled={f.sending}>{f.sending ? "Sending…" : "Send message"}</button>
      </form>
    </>
  );
}
