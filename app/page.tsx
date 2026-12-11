import Link from "next/link";
import Image from "next/image";
import HeroSearch from "@/components/HeroSearch";
import ExpertiseCards from "@/components/ExpertiseCards";
import NextBand from "@/components/NextBand";
import TeamInterlude from "@/components/TeamInterlude";
import Testimonials from "@/components/Testimonials";
import ListingCard from "@/components/ListingCard";
import { getListings, TOWNS, money, PLACEHOLDER_PHOTO } from "@/lib/listings";

export const revalidate = 3600;

export default async function Home() {
  const all = await getListings();
  const mine = all.filter((l) => l.ours);
  // Until CRG has its own listings in the feed, feature the newest ones instead.
  const featuredOurs = mine.length > 0;
  const ours = featuredOurs ? mine.slice(0, 4) : [...all].sort((a, b) => a.dom - b.dom).slice(0, 4);
  return (
    <>
      <section className="hero2">
        <div className="hero2-bg"><Image src="/hero-estate-2.webp" alt="Stone estate home at sunset with a horse grazing behind a split-rail fence" fill priority sizes="100vw" quality={88} style={{ objectFit: "cover", objectPosition: "62% 58%" }} /></div>
        <div className="wrap hero2-inner">
          <p className="hero2-eyebrow">Charlotte Realty Group</p>
          <h1 className="hero2-h">Capital District &amp;<br />Southern Adirondack <em>Real&nbsp;Estate</em></h1>
          <span className="hero2-rule" aria-hidden="true" />
          <p className="hero2-lede">Distinguished residences, equestrian estates, investment property and land, guided by three specialists.</p>
          <div className="hero2-ctas">
            <Link href="/search" className="hero2-btn solid">Explore properties <span aria-hidden="true">→</span></Link>
            <Link href="/agents" className="hero2-btn ghost">Meet our team</Link>
          </div>
        </div>
      </section>
      <div className="wrap hero2-search"><HeroSearch /></div>

      <ExpertiseCards />

      <TeamInterlude />

      <section className="band">
        <div className="wrap">
          <div className="section-head">
            <div><div className="eyebrow">{featuredOurs ? "Our listings" : "Just listed"}</div><h2>Featured properties</h2><p>{featuredOurs ? "Homes and land listed by Charlotte Realty Group." : "The newest homes and land on the market in our area."}</p></div>
            <Link className="btn ghost" href="/search">See all homes</Link>
          </div>
          <div className="grid grid-4">{ours.map((l) => <ListingCard key={l.id} l={l} />)}</div>
        </div>
      </section>

      <Testimonials />

      <NextBand />

      <section className="band" style={{ background: "var(--paper)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="wrap">
          <div className="section-head"><div><div className="eyebrow">Explore by town</div><h2>Where would you like to live?</h2></div></div>
          <div className="towns">
            {TOWNS.map((t) => {
              const n = all.filter((l) => l.town === t);
              const lo = Math.min(...n.map((l) => l.price));
              return (
                <Link key={t} className="town" href={`/search?town=${encodeURIComponent(t)}`}>
                  <strong>{t}</strong>
                  <span>{n.length} listing{n.length === 1 ? "" : "s"}{n.length ? ` · from ${money(lo)}` : ""}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="panel">
            <div className="eyebrow">Thinking of selling?</div>
            <h2 style={{ fontSize: "2rem" }}>Find out what your home is worth</h2>
            <p style={{ margin: 0, color: "var(--muted)" }}>Get a free, no-obligation market analysis based on recent sales in your town, not a website&apos;s guess.</p>
            <div><Link className="btn ghost" href="/sell">Request a home valuation</Link></div>
          </div>
          <div className="panel" style={{ background: "transparent", borderColor: "transparent", padding: 0 }}>
            <div className="photo-frame"><Image src="/estate-showcase.webp" alt="A Charlotte Realty Group for-sale sign in front of a stone estate home at golden hour" fill sizes="(max-width: 820px) 100vw, 560px" style={{ objectFit: "cover", objectPosition: "60% 50%" }} /></div>
            <p className="quote">“Real estate is more than a transaction. It&apos;s an investment, a way of life, and often a&nbsp;legacy.”</p>
            <div className="small quote-by">The Charlotte Realty Group team</div>
          </div>
        </div>
      </section>
    </>
  );
}
