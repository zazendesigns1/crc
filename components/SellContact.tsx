"use client";
import { BROKERAGE } from "@/lib/listings";
import { useSendForm, Honeypot } from "@/lib/sendForm";

/** Full-width green valuation section, styled like the Get in touch overlay. Emails the office via /api/contact. */
export default function SellContact() {
  const f = useSendForm("Home valuation request");
  return (
    <section className="sell-contact" id="valuation">
      <div className="cov-inner">
        {f.sent ? (
          <div className="cov-sent">
            <h2>Thanks, we&apos;ll be in touch soon.</h2>
            <p>Your request is on its way. We&apos;ll reply within one business day.</p>
          </div>
        ) : (
          <>
            <h2>What is your home worth?</h2>
            <p className="cov-sub">Tell us about your property and we&apos;ll send a free market analysis based on recent sales near you, or call us at <a href={BROKERAGE.phoneHref}>{BROKERAGE.phone}</a>.</p>
            <form className="cov-form" onSubmit={f.onSubmit}>
              <Honeypot />
              <input aria-label="Property address" placeholder="Property address *" required />
              <div className="cov-row">
                <input aria-label="Bedrooms" placeholder="Bedrooms" inputMode="numeric" />
                <input aria-label="Acres" placeholder="Acres" inputMode="decimal" />
              </div>
              <div className="cov-row">
                <input aria-label="Your name" placeholder="Your name *" required autoComplete="name" />
                <input aria-label="Phone number" placeholder="Phone number" type="tel" autoComplete="tel" />
              </div>
              <input aria-label="Your email" placeholder="Your email *" type="email" required autoComplete="email" />
              <select aria-label="Timeline" defaultValue="">
                <option value="" disabled>When are you thinking of selling?</option>
                <option>Just curious</option><option>Within 3 months</option><option>3–6 months</option><option>6+ months</option>
              </select>
              <p className="cov-consent">By sending your request, you agree that {BROKERAGE.name} may call or text you about your property. Consent is not a condition of buying any property, goods or services.</p>
              {f.error && <p className="form-err" role="alert">Sorry, your message didn&apos;t go through. Please call us at <a href={BROKERAGE.phoneHref}>{BROKERAGE.phone}</a>.</p>}
              <button type="submit" className="cov-send" disabled={f.sending}>{f.sending ? "Sending…" : "Request my valuation"}</button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
