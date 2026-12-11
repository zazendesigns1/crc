import type { MetadataRoute } from "next";
import { AGENTS } from "@/lib/agents";
import { getListings, isLive } from "@/lib/listings";

const BASE = "https://charlotterealtygrp.com";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages = ["", "/search", "/expertise", "/investment", "/approach", "/agents", "/sell", "/contact"].map((p) => ({
    url: `${BASE}${p}`, lastModified: now, changeFrequency: (p === "/search" ? "daily" : "monthly") as "daily" | "monthly", priority: p === "" ? 1 : 0.7,
  }));
  const agents = AGENTS.map((a) => ({ url: `${BASE}/agents/${a.slug}`, lastModified: now, priority: 0.6 }));
  // Listing pages only go in once the real MLS feed is live (sample listings must not be indexed).
  const listings = isLive() ? (await getListings()).map((l) => ({ url: `${BASE}/listings/${l.id}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.5 })) : [];
  return [...pages, ...agents, ...listings];
}
