/**
 * Spark API (FBS / Flexmls) → Listing mapper for the Global MLS IDX feed.
 *
 * Server-only. The access token lives in the SPARK_ACCESS_TOKEN env var on Vercel —
 * never in code. When the var is missing, the site falls back to the sample listings
 * in lib/listings.ts, so previews keep working.
 *
 * Optional env vars:
 *   SPARK_OFFICE_ID — Charlotte Realty Group's Flexmls office id, used to mark "CRG Listing".
 *   SPARK_FILTER    — overrides the default _filter (e.g. to narrow to certain counties).
 *
 * Global MLS IDX rules handled here or in the UI:
 *   - Data refreshes at least every 12 hours (we revalidate hourly).
 *   - Only active / under-contract listings; expired, withdrawn, cancelled and closed are never requested.
 *   - Agent-only remarks, showing instructions and seller/occupant contact fields are never mapped.
 *   - Listing agent name + phone and listing office are kept for the courtesy line.
 *   - Photos are used as delivered (MLS watermarks untouched).
 */
import type { Listing, ListingStatus, ListingType } from "./listings";

const API = "https://sparkapi.com/v1";
const REVALIDATE = 60 * 60; // 1 hour
const PAGE_SIZE = 25; // Spark's max per page for /listings
const MAX_PAGES = 40; // up to 1,000 listings (IDX rules require ≥ 500 per search)

const DEFAULT_FILTER = "MlsStatus Eq 'Active' Or MlsStatus Eq 'Active Under Contract' Or MlsStatus Eq 'Pending'";

type Photo = { Uri300?: string; Uri640?: string; Uri800?: string; Uri1024?: string; Uri1280?: string; UriLarge?: string; Primary?: boolean };
type SF = Record<string, unknown> & { Photos?: Photo[] };
type SparkResult = { Id: string; StandardFields: SF };
type SparkResponse = { D: { Success: boolean; Results: SparkResult[]; Pagination?: { TotalPages: number; CurrentPage: number } } };

export const sparkEnabled = () => Boolean(process.env.SPARK_ACCESS_TOKEN);

async function spark(path: string, params: Record<string, string>): Promise<SparkResponse | null> {
  const qs = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`${API}${path}?${qs}`, {
      headers: {
        Authorization: `OAuth ${process.env.SPARK_ACCESS_TOKEN}`,
        Accept: "application/json",
        "X-SparkApi-User-Agent": "CharlotteRealtyGroup-Website",
      },
      next: { revalidate: REVALIDATE, tags: ["spark"] },
    });
    if (!res.ok) {
      console.error(`[spark] ${path} → HTTP ${res.status}`);
      return null;
    }
    return (await res.json()) as SparkResponse;
  } catch (e) {
    console.error("[spark] fetch failed", e);
    return null;
  }
}

/* ---------- field helpers ---------- */

// Spark masks fields the key isn't allowed to see as "********".
const str = (v: unknown): string => (typeof v === "string" && !/^\*+$/.test(v) ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseFloat(str(v).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const title = (s: string) => s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());

function mapType(f: SF): ListingType {
  const t = `${str(f.PropertyClass)} ${str(f.PropertySubType)} ${str(f.PropertyTypeLabel)} ${str(f.PropertyType)}`.toLowerCase();
  if (/land|lot|acreage|vacant/.test(t)) return "Land";
  if (/farm|agri|equestrian|horse/.test(t)) return "Farm";
  if (/multi|duplex|triplex|income|2-4/.test(t)) return "Multi-family";
  return "House";
}

function mapStatus(f: SF): ListingStatus {
  const s = str(f.MlsStatus).toLowerCase();
  if (/pending|under contract/.test(s)) return "Pending";
  const change = str(f.MajorChangeType).toLowerCase();
  if (/price/.test(change) && num(f.ListPrice) < num(f.OriginalListPrice)) return "Price reduced";
  const dom = daysOnMarket(f);
  if (/new/.test(change) || dom <= 7) return "New";
  return "Active";
}

function daysOnMarket(f: SF): number {
  const d = num(f.DaysOnMarket) || num(f.CumulativeDaysOnMarket);
  if (d) return d;
  const on = Date.parse(str(f.OnMarketDate) || str(f.ListingContractDate));
  return Number.isFinite(on) ? Math.max(0, Math.round((Date.now() - on) / 864e5)) : 0;
}

function address(f: SF): string {
  const first = str(f.UnparsedFirstLineAddress);
  if (first) return title(first);
  const parts = [f.StreetNumber, f.StreetDirPrefix, f.StreetName, f.StreetSuffix, f.StreetDirSuffix].map(str).filter(Boolean);
  return parts.length ? title(parts.join(" ")) : "Address withheld";
}

// Project lat/lng onto the 900×560 preview map (Washington / Saratoga / Rensselaer counties).
const BOUNDS = { n: 43.45, s: 42.75, w: -73.85, e: -73.25 };
function mapXY(f: SF) {
  const lat = num(f.Latitude), lng = num(f.Longitude);
  if (!lat || !lng) return { x: 450, y: 280 };
  const x = ((lng - BOUNDS.w) / (BOUNDS.e - BOUNDS.w)) * 900;
  const y = ((BOUNDS.n - lat) / (BOUNDS.n - BOUNDS.s)) * 560;
  return { x: Math.min(880, Math.max(20, x)), y: Math.min(540, Math.max(20, y)) };
}

function photos(f: SF): string[] {
  const list = (f.Photos ?? []).slice().sort((a, b) => Number(!!b.Primary) - Number(!!a.Primary));
  const urls = list.map((p) => p.Uri1280 || p.Uri1024 || p.UriLarge || p.Uri800 || p.Uri640 || "").filter(Boolean);
  return urls.length ? urls : ["/placeholder-home.webp"];
}

function features(f: SF): string[] {
  // Spark returns some amenities as { "Feature Name": true } objects; flatten whichever exist.
  const out: string[] = [];
  for (const key of ["WaterfrontFeatures", "Basement", "FireplaceFeatures", "GarageType", "View", "Cooling", "PoolFeatures"]) {
    const v = f[key];
    if (typeof v === "string" && str(v)) out.push(...str(v).split(/\s*,\s*/));
    else if (v && typeof v === "object") out.push(...Object.keys(v as object));
  }
  return [...new Set(out.filter((s) => s && !/^none$/i.test(s)))].slice(0, 8);
}

const join = (v: unknown) => (v && typeof v === "object" ? Object.keys(v as object).join(", ") : str(v));

export function toListing(r: SparkResult): Listing {
  const f = r.StandardFields;
  const officeId = process.env.SPARK_OFFICE_ID;
  const agent = [str(f.ListAgentFirstName), str(f.ListAgentLastName)].filter(Boolean).join(" ") || str(f.ListAgentName);
  return {
    id: r.Id,
    mls: str(f.ListingId),
    addr: address(f),
    town: title(str(f.City)),
    zip: str(f.PostalCode),
    price: num(f.ListPrice),
    beds: num(f.BedsTotal),
    baths: num(f.BathsTotal) || num(f.BathsFull) + num(f.BathsHalf) / 2,
    sqft: num(f.BuildingAreaTotal) || num(f.LivingArea),
    acres: Math.round((num(f.LotSizeAcres) || num(f.LotSizeArea) / 43560) * 100) / 100,
    type: mapType(f),
    status: mapStatus(f),
    dom: daysOnMarket(f),
    year: num(f.YearBuilt) || null,
    ours: Boolean(officeId && str(f.ListOfficeId) === officeId),
    office: str(f.ListOfficeName),
    agentName: agent,
    agentPhone: str(f.ListAgentCellPhone) || str(f.ListAgentPreferredPhone) || str(f.ListAgentDirectPhone) || str(f.ListAgentOfficePhone),
    feat: features(f),
    heat: join(f.Heating),
    water: join(f.WaterSource),
    sewer: join(f.Sewer),
    school: str(f.HighSchoolDistrict) || str(f.SchoolDistrict),
    tax: num(f.TaxAmount) || num(f.TaxAnnualAmount),
    desc: str(f.PublicRemarks),
    photos: photos(f),
    ...mapXY(f),
    lat: num(f.Latitude) || undefined,
    lng: num(f.Longitude) || undefined,
  };
}

/* ---------- public API ---------- */

export async function fetchSparkListings(): Promise<Listing[] | null> {
  const base = {
    _filter: process.env.SPARK_FILTER || DEFAULT_FILTER,
    _limit: String(PAGE_SIZE),
    _expand: "PrimaryPhoto",
    _orderby: "-ModificationTimestamp",
    _pagination: "1",
  };
  const first = await spark("/listings", { ...base, _page: "1" });
  if (!first?.D?.Success) return null;
  const total = Math.min(first.D.Pagination?.TotalPages ?? 1, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: total - 1 }, (_, i) => spark("/listings", { ...base, _page: String(i + 2) })),
  );
  const results = [first, ...rest].flatMap((r) => r?.D?.Results ?? []);
  return results.map(toListing).filter((l) => l.price > 0);
}

export async function fetchSparkListing(id: string): Promise<Listing | null> {
  if (!/^[A-Za-z0-9]+$/.test(id)) return null;
  const r = await spark(`/listings/${id}`, { _expand: "Photos" });
  const hit = r?.D?.Success ? r.D.Results[0] : undefined;
  if (!hit) return null;
  // Never show off-market listings, even by direct link.
  if (/expired|withdrawn|cancel|closed|sold|off market/i.test(str(hit.StandardFields.MlsStatus))) return null;
  return toListing(hit);
}
