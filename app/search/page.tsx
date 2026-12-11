import { Suspense } from "react";
import type { Metadata } from "next";
import SearchClient from "@/components/SearchClient";
import { getListings, IDX_DISCLAIMER, dataUpdated } from "@/lib/listings";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Search Homes for Sale", description: "Search homes, farms and land for sale in the Capital District and Southern Adirondacks." };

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
