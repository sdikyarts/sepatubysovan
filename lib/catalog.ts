import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Product } from "@/lib/products";

// The product catalogue, read from Postgres.
//   getCatalog()   cached (tag "products"): for rendering pages. Admin edits clear the tag.
//   loadProducts() uncached: for server-side checks (sizes, sold out, hidden) that must be exact.

/** Uploaded photos, or the original catalogue image when none are uploaded yet. */
function photoList(images: string[], image: string | null) {
  if (images.length) return images;
  return image ? [image] : [];
}

export const PRODUCTS_TAG = "products";

type Row = {
  id: string; brand: string; brand_slug: string; gender: Product["gender"]; name: string; image: string;
  images: string[]; price: number; old_price: number; sizes: string[]; sold_out: string[]; details: [string, string][]; visible: boolean;
};

const toProduct = (r: Row): Product => ({
  id: r.id, brand: r.brand, brandSlug: r.brand_slug, gender: r.gender, name: r.name, image: r.image,
  images: photoList(r.images, r.image),
  price: r.price, oldPrice: r.old_price, sizes: r.sizes, soldOut: r.sold_out, details: r.details, visible: r.visible,
});

/** Every product, hidden ones included (order history still needs them), in display order. */
export async function loadProducts(): Promise<Product[]> {
  const { rows } = await db.query<Row>(
    `select id, brand, brand_slug, gender, name, image, images, price, old_price, sizes, sold_out, details, visible
     from products order by position, created_at`,
  );
  return rows.map(toProduct);
}

export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours"); // safety net; edits refresh it immediately via the tag
  return loadProducts();
}
