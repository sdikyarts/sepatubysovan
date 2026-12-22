import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageLoading from "@/app/components/PageLoading";
import { genders } from "@/lib/products";
import ProductListing from "../ProductListing";

export function generateStaticParams() {
  return genders.map((gender) => ({ brand: gender.toLowerCase() }));
}

// params are read inside <Suspense> so every category link shares one instant navigation shell.
export default function GenderPage({ params }: PageProps<"/produk/[brand]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <GenderContent params={params} />
    </Suspense>
  );
}

async function GenderContent({ params }: Readonly<{ params: PageProps<"/produk/[brand]">["params"] }>) {
  // This segment shares its folder with product pages (/produk/[brand]/...), so it is named [brand], but here it holds a gender.
  const { brand: slug } = await params;
  const gender = genders.find((g) => g.toLowerCase() === slug);
  if (!gender) notFound();

  return (
    <ProductListing
      key={gender}
      title={gender}
      gender={gender}
      crumbs={[{ label: "Home", href: "/" }, { label: "Produk", href: "/produk" }, { label: gender }]}
    />
  );
}
