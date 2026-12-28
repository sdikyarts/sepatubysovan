// Adds or updates products from a catalogue file, with their photos, on one environment (the
// Neon branch in DATABASE_URL_UNPOOLED and its product-photos bucket). Safe to run again:
// photos already uploaded are skipped and products are updated in place.
//
//   node --env-file=.env.local scripts/import-products.mjs db/catalog/instagram.json <photo folder>
//
// The photo folder holds <product id>-1.webp, <product id>-2.webp, ... in gallery order.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";

const [catalogFile, photoDir] = process.argv.slice(2);
if (!catalogFile || !photoDir) {
  console.error("Usage: node --env-file=.env.local scripts/import-products.mjs <catalogue.json> <photo folder>");
  process.exit(1);
}

const BUCKET = "product-photos"; // same bucket and URL shape as lib/admin-products.ts
const s3 = new S3Client({ forcePathStyle: true });
const products = JSON.parse(await readFile(catalogFile, "utf8"));

async function upload(id, n) {
  const key = `products/${id}/${n}.webp`;
  const exists = await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key })).then(() => true, (error) => {
    if (error.$metadata?.httpStatusCode === 404) return false;
    throw error;
  });
  if (!exists) {
    await s3.send(new PutObjectCommand({
      Bucket: BUCKET, Key: key, Body: await readFile(path.join(photoDir, `${id}-${n}.webp`)),
      ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable",
    }));
  }
  return `${process.env.AWS_ENDPOINT_URL_S3}/${BUCKET}/${key}`;
}

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();
try {
  const ready = [];
  // Eight products at a time; one at a time takes many minutes for a full catalogue.
  for (let i = 0; i < products.length; i += 8) {
    ready.push(...await Promise.all(products.slice(i, i + 8).map(async (product) => ({
      ...product,
      images: await Promise.all(Array.from({ length: product.photos }, (_, n) => upload(product.id, n + 1))),
    }))));
    console.log(`photos ready: ${ready.length} of ${products.length} products`);
  }
  // All products change together, so the shop never shows half an import.
  await client.query("begin");
  for (const [index, p] of ready.entries()) {
    await client.query(
      `insert into products (id, brand, brand_slug, gender, name, image, images, price, old_price, sizes, details, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       on conflict (id) do update set brand = excluded.brand, brand_slug = excluded.brand_slug, gender = excluded.gender, name = excluded.name,
         image = excluded.image, images = excluded.images, price = excluded.price, old_price = excluded.old_price, sizes = excluded.sizes,
         sold_out = '{}', position = excluded.position, updated_at = now(),
         details = case when products.details = '[]'::jsonb then excluded.details else products.details end`,
      [p.id, p.brand, slug(p.brand), p.gender, p.name, p.images[0], p.images, p.price, p.oldPrice, p.sizes, JSON.stringify(p.details), index + 1],
    );
  }
  await client.query("commit");
  console.log(`branch ${process.env.NEON_BRANCH ?? "?"}: ${ready.length} products saved.`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
} finally {
  await client.end();
}
