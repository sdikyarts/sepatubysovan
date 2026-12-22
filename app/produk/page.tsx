import { Suspense } from "react";
import ProductListing from "./ProductListing";

async function SearchResults({ searchParams }: Readonly<{ searchParams: PageProps<"/produk">["searchParams"] }>) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";

  return (
    <ProductListing
      key={query}
      title={query ? `Hasil “${query}”` : "Semua Produk"}
      query={query}
      crumbs={[{ label: "Home", href: "/" }, { label: "Produk" }]}
    />
  );
}

export default function ProdukPage({ searchParams }: PageProps<"/produk">) {
  return (
    <Suspense>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
