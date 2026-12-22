import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageLoading from "@/app/components/PageLoading";
import { getCatalog } from "@/lib/catalog";
import { findProduct, productHref } from "@/lib/products";
import ProductDetail from "./ProductDetail";

export async function generateStaticParams() {
  return (await getCatalog()).filter((p) => p.visible).map((p) => {
    const [, , brand, gender, id] = productHref(p).split("/");
    return { brand, gender, id };
  });
}

type Params = PageProps<"/produk/[brand]/[gender]/[id]">["params"];

// params are read inside <Suspense> so every product link shares one instant navigation shell.
export default function ProductPage({ params }: PageProps<"/produk/[brand]/[gender]/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Readonly<{ params: Params }>) {
  const { brand, gender, id } = await params;
  const products = (await getCatalog()).filter((p) => p.visible); // hidden products 404
  const product = findProduct(products, brand, gender, id);
  if (!product) notFound();

  const others = products.filter((p) => p.id !== product.id);
  const related = others.filter((p) => p.gender === product.gender);
  const more = others.filter((p) => p.gender !== product.gender);

  return <ProductDetail product={product} related={related} more={more} />;
}
