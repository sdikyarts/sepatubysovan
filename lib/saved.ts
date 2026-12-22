import "server-only";
import { db } from "@/lib/db";
import { loadProducts } from "@/lib/catalog";
import type { CartItem } from "@/lib/store";

// Server side of the signed-in customer's wishlist and cart. Each PUT replaces the whole
// list (lists are small), validated against the product catalogue.

export class SavedInputError extends Error {}

export async function getWishlist(userId: string): Promise<string[]> {
  const { rows } = await db.query<{ product_id: string }>(
    "select product_id from wishlist_items where user_id = $1 order by created_at, product_id",
    [userId],
  );
  return rows.map((r) => r.product_id);
}

export async function setWishlist(userId: string, input: unknown): Promise<string[]> {
  if (!Array.isArray(input)) throw new SavedInputError("Wishlist tidak valid.");
  const ids = [...new Set(input.map(String))];
  const products = await loadProducts();
  if (ids.length > 200 || ids.some((id) => !products.some((p) => p.id === id))) throw new SavedInputError("Produk tidak ditemukan.");

  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query("delete from wishlist_items where user_id = $1 and not (product_id = any($2))", [userId, ids]);
    // Insert in list order so created_at keeps the order the customer added them.
    for (const id of ids) {
      await client.query("insert into wishlist_items (user_id, product_id) values ($1, $2) on conflict do nothing", [userId, id]);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  return getWishlist(userId);
}

export async function getCart(userId: string): Promise<CartItem[]> {
  const { rows } = await db.query<{ product_id: string; size: string; quantity: number }>(
    "select product_id, size, quantity from cart_items where user_id = $1 order by updated_at, product_id, size",
    [userId],
  );
  return rows.map((r) => ({ productId: r.product_id, size: r.size, quantity: r.quantity }));
}

export async function setCart(userId: string, input: unknown): Promise<CartItem[]> {
  if (!Array.isArray(input) || input.length > 100) throw new SavedInputError("Cart tidak valid.");
  const products = await loadProducts();
  const merged = new Map<string, CartItem>();
  for (const raw of input as Partial<CartItem>[]) {
    const product = products.find((p) => p.id === raw?.productId);
    const quantity = Number(raw?.quantity);
    if (!product || !raw?.size || !product.sizes.includes(raw.size)) throw new SavedInputError("Ada produk atau ukuran yang tidak tersedia.");
    // A product hidden by the shop leaves carts quietly (the browser takes the cleaned list
    // from the response) instead of making every later cart change fail.
    if (!product.visible) continue;
    if (!Number.isInteger(quantity) || quantity < 1) throw new SavedInputError("Jumlah produk tidak valid.");
    const key = `${product.id}|${raw.size}`;
    const existing = merged.get(key);
    merged.set(key, { productId: product.id, size: raw.size, quantity: Math.min(99, (existing?.quantity ?? 0) + quantity) });
  }
  const items = [...merged.values()];

  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query("delete from cart_items where user_id = $1", [userId]);
    for (const item of items) {
      await client.query(
        "insert into cart_items (user_id, product_id, size, quantity) values ($1, $2, $3, $4)",
        [userId, item.productId, item.size, item.quantity],
      );
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  return items;
}
