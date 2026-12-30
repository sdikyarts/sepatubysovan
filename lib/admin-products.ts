import "server-only";
import { randomUUID } from "node:crypto";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { db } from "@/lib/db";
import { genders, type Product } from "@/lib/products";
import { bySize, SIZE_PATTERN } from "@/lib/sizes";
import { s3 } from "@/lib/storage";

// Server side of the admin product editor. Every function validates its input; callers
// (app/admin/produk/actions.ts) check the staff permission first and refresh the cache after.

export class ProductInputError extends Error {}

/** Uploaded photos, or the original catalogue image when none are uploaded yet. */
function photoList(images: string[], image: string | null) {
  if (images.length) return images;
  return image ? [image] : [];
}

export const PHOTO_BUCKET = "product-photos"; // public_read (neon.ts)
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export const slugify = (text: string) =>
  text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").replace(/-$/, "") /* runs already collapsed to one dash */.slice(0, 60);

/** Public URL of a photo in this branch's bucket. */
export const photoUrl = (key: string) => `${process.env.AWS_ENDPOINT_URL_S3}/${PHOTO_BUCKET}/${key}`;

/** Only photos uploaded to this product's folder in our bucket, or the original /public photos. */
function isAllowedPhoto(productId: string, url: string) {
  if (/^\/home\/[\w.-]+\.(png|jpe?g|webp)$/.test(url)) return true;
  return url.startsWith(photoUrl(`products/${productId}/`)) && /\.(png|jpe?g|webp)$/.test(url);
}

export type ProductDetailsInput = {
  name?: string; brand?: string; gender?: string; price?: number | string; oldPrice?: number | string;
  details?: [string, string][];
};

function cleanDetails(input: ProductDetailsInput) {
  const name = String(input.name ?? "").trim();
  const brand = String(input.brand ?? "").trim();
  const gender = String(input.gender ?? "") as Product["gender"];
  const price = Number(input.price);
  const oldPrice = Number(input.oldPrice);
  if (!name || name.length > 80) throw new ProductInputError("Nama produk wajib diisi (maks. 80 karakter).");
  if (!brand || brand.length > 40) throw new ProductInputError("Brand wajib diisi (maks. 40 karakter).");
  if (!genders.includes(gender)) throw new ProductInputError("Pilih gender: Men, Women, Unisex, atau Kids.");
  if (!Number.isInteger(price) || price < 1000) throw new ProductInputError("Harga harus angka bulat, minimal 1.000.");
  if (!Number.isInteger(oldPrice) || oldPrice < price) throw new ProductInputError("Harga coret harus angka bulat dan tidak lebih kecil dari harga jual.");
  const details = (input.details ?? [])
    .map(([label, value]) => [String(label ?? "").trim(), String(value ?? "").trim()] as [string, string])
    .filter(([label, value]) => label || value);
  if (details.length > 30) throw new ProductInputError("Maksimal 30 baris Detail Barang.");
  if (details.some(([label, value]) => !label || !value || label.length > 60 || value.length > 200)) {
    throw new ProductInputError("Setiap baris Detail Barang butuh label (maks. 60) dan isi (maks. 200).");
  }
  return { name, brand, brandSlug: slugify(brand), gender, price, oldPrice, details };
}

export type AdminProduct = Product & { position: number; updatedAt: string };

export async function listAdminProducts(): Promise<AdminProduct[]> {
  const { rows } = await db.query(
    `select id, brand, brand_slug, gender, name, image, images, price, old_price, sizes, sold_out, details, visible, position, updated_at
     from products order by position, created_at`,
  );
  return rows.map((r) => ({
    id: r.id, brand: r.brand, brandSlug: r.brand_slug, gender: r.gender, name: r.name, image: r.image,
    images: photoList(r.images, r.image), price: r.price, oldPrice: r.old_price, sizes: r.sizes,
    soldOut: r.sold_out, details: r.details, visible: r.visible, position: r.position, updatedAt: r.updated_at.toISOString(),
  }));
}

export async function getAdminProduct(id: string) {
  return (await listAdminProducts()).find((p) => p.id === id) ?? null;
}

/**
 * New products start hidden with no photo, so nothing half-finished reaches the shop. They go
 * first in the shop's order ("Koleksi Terbaru"). A copy also takes over the sizes of the product
 * it was made from, all in stock.
 */
export async function createProduct(input: ProductDetailsInput, copiedFrom?: string) {
  const d = cleanDetails(input);
  const base = slugify(d.name) || "produk";
  let id = base;
  // First free id: base, then base-2, base-3, ...
  let n = 2;
  while ((await db.query("select 1 from products where id = $1", [id])).rowCount) {
    id = `${base}-${n}`;
    n++;
  }
  await db.query(
    `insert into products (id, brand, brand_slug, gender, name, image, images, price, old_price, sizes, details, visible, position)
     values ($1, $2, $3, $4, $5, '', '{}', $6, $7, coalesce((select sizes from products where id = $9), '{40,41,42,43,44}'), $8, false,
             (select coalesce(min(position), 1) - 1 from products))`,
    [id, d.brand, d.brandSlug, d.gender, d.name, d.price, d.oldPrice, JSON.stringify(d.details), copiedFrom ?? null],
  );
  return id;
}

export async function updateDetails(id: string, input: ProductDetailsInput) {
  const d = cleanDetails(input);
  const { rowCount } = await db.query(
    `update products set name = $2, brand = $3, brand_slug = $4, gender = $5, price = $6, old_price = $7, details = $8, updated_at = now()
     where id = $1`,
    [id, d.name, d.brand, d.brandSlug, d.gender, d.price, d.oldPrice, JSON.stringify(d.details)],
  );
  if (!rowCount) throw new ProductInputError("Produk tidak ditemukan.");
}

export async function updateStock(id: string, sizesInput: unknown, soldOutInput: unknown) {
  const sizes = [...new Set((Array.isArray(sizesInput) ? sizesInput : []).map(String))].sort(bySize);
  const soldOut = [...new Set((Array.isArray(soldOutInput) ? soldOutInput : []).map(String))];
  if (!sizes.length) throw new ProductInputError("Produk butuh minimal satu ukuran.");
  if (sizes.length > 20 || sizes.some((s) => !SIZE_PATTERN.test(s))) throw new ProductInputError("Ukuran harus angka EU, contoh 42, 42.5 atau 42 2/3.");
  if (soldOut.some((s) => !sizes.includes(s))) throw new ProductInputError("Ukuran habis harus termasuk ukuran yang dijual.");
  const { rowCount } = await db.query("update products set sizes = $2, sold_out = $3, updated_at = now() where id = $1", [id, sizes, soldOut]);
  if (!rowCount) throw new ProductInputError("Produk tidak ditemukan.");
}

export async function setVisible(id: string, visible: boolean) {
  if (visible) {
    const { rows } = await db.query<{ n: number }>("select cardinality(images) as n from products where id = $1", [id]);
    if (!rows[0]) throw new ProductInputError("Produk tidak ditemukan.");
    if (!rows[0].n) throw new ProductInputError("Tambahkan minimal satu foto sebelum menampilkan produk.");
  }
  await db.query("update products set visible = $2, updated_at = now() where id = $1", [id, visible]);
}

/** Swaps the product with its neighbour in display order. */
export async function move(id: string, direction: "up" | "down") {
  const client = await db.connect();
  try {
    await client.query("begin");
    // Normalise positions to 1..n first so swaps are always well defined.
    await client.query(
      `update products p set position = o.rn from (select id, row_number() over (order by position, created_at) as rn from products) o where p.id = o.id`,
    );
    const { rows } = await client.query<{ id: string; position: number }>("select id, position from products order by position");
    const index = rows.findIndex((r) => r.id === id);
    const other = rows[direction === "up" ? index - 1 : index + 1];
    if (index >= 0 && other) {
      await client.query("update products set position = $2 where id = $1", [id, other.position]);
      await client.query("update products set position = $2 where id = $1", [other.id, rows[index].position]);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Replaces the gallery (reorder / remove / choose main). images[0] becomes the main photo. */
export async function setImages(id: string, input: unknown) {
  const images = [...new Set((Array.isArray(input) ? input : []).map(String))];
  if (images.length > 12) throw new ProductInputError("Maksimal 12 foto per produk.");
  if (images.some((url) => !isAllowedPhoto(id, url))) throw new ProductInputError("Foto tidak valid.");
  const { rows } = await db.query<{ visible: boolean }>(
    "update products set images = $2::text[], image = coalesce(($2::text[])[1], ''), updated_at = now() where id = $1 returning visible",
    [id, images],
  );
  if (!rows[0]) throw new ProductInputError("Produk tidak ditemukan.");
  if (!images.length && rows[0].visible) {
    await db.query("update products set visible = false where id = $1", [id]);
  }
}

/**
 * Signed upload form for one photo. The storage service itself enforces the content type and
 * the 5 MB limit, so the browser can upload directly without the file passing through us.
 */
export async function presignPhoto(id: string, contentType: string) {
  const ext = PHOTO_TYPES[contentType];
  if (!ext) throw new ProductInputError("Foto harus JPEG, PNG, atau WebP.");
  if (!(await db.query("select 1 from products where id = $1", [id])).rowCount) throw new ProductInputError("Produk tidak ditemukan.");
  const key = `products/${id}/${randomUUID()}.${ext}`;
  const { url, fields } = await createPresignedPost(s3, {
    Bucket: PHOTO_BUCKET,
    Key: key,
    Conditions: [["content-length-range", 1, PHOTO_MAX_BYTES], ["eq", "$Content-Type", contentType]],
    Fields: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
    Expires: 300,
  });
  return { url, fields, publicUrl: photoUrl(key) };
}
