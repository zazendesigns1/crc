import { Suspense } from "react";
import type { Metadata } from "next";
import SearchClient from "@/components/SearchClient";
import { getListings, IDX_DISCLAIMER, dataUpdated, isLive } from "@/lib/listings";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return {
    title: "Search Homes for Sale",
    description: "Search homes, farms and land for sale in the Capital District and Southern Adirondacks.",
    // Keep sample listings out of Google until the real MLS feed is connected.
    ...(isLive() ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function SearchPage() {
  const listings = await getListings();
  return (
    <>
      <Suspense>
        <SearchClient listings={listings} />
      </Suspense>
      <div className="wrap"><p className="idx-note">{IDX_DISCLAIMER} Data last updated {dataUpdated()}.</p></div>
    </>
  );
}
