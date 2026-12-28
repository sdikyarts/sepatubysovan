import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { loadProducts } from "@/lib/catalog";
import { promoDiscount } from "@/lib/promo";
import { checkPromo, PromoError } from "@/lib/promos";

import type { OrderStatus, ShippingId } from "@/lib/order-flow";

export type { OrderStatus, ShippingId };
export type Contact = { name: string; email: string; phone: string; taxInvoice: boolean };
export type Address = { street: string; province: string; city: string; district: string; postalCode: string; note: string };

export type Order = {
  id: string;
  status: OrderStatus;
  shipping: ShippingId;
  payment: string;
  contact: Contact;
  address: Address | null;
  shippingCost: number;
  promoCode: string | null;
  discount: number; // IDR taken off the products by promoCode
  total: number; // products - discount + shipping
  courier: string | null;
  trackingNumber: string | null;
  createdAt: string; // ISO
  items: { productId: string; size: string; quantity: number; unitPrice: number }[];
};

// Server-side source of truth for shipping prices (mirrors app/cart/checkout-store.ts).
const SHIPPING_COST: Record<ShippingId, number> = { reguler: 0, express: 25_000, pickup: 0 };
const PAYMENTS = new Set(["gopay", "shopeepay", "ovo", "dana", "qris", "bca", "mandiri", "bni", "bri", "mastercard", "visa"]);

export class OrderInputError extends Error {}

function newOrderId(now: Date) {
  const jakarta = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return `SBS-${jakarta.replaceAll("-", "")}-${randomInt(1000, 10000)}`;
}

type Input = {
  items?: { productId?: string; size?: string; quantity?: number }[];
  shipping?: string;
  payment?: string;
  contact?: Partial<Contact>;
  address?: Partial<Address> | null;
  promoCode?: string;
};

/** Validates the cart and checkout details, prices them from the catalogue, and saves the order. */
export async function createOrder(userId: string, input: Input): Promise<Order> {
  const shipping = input.shipping as ShippingId;
  if (!(shipping in SHIPPING_COST)) throw new OrderInputError("Tipe pengiriman tidak valid.");
  if (!input.payment || !PAYMENTS.has(input.payment)) throw new OrderInputError("Metode pembayaran tidak valid.");
  const contact = input.contact;
  if (!contact?.name || !contact.email || !contact.phone) throw new OrderInputError("Detail kontak belum lengkap.");
  if (shipping !== "pickup" && !input.address?.street) throw new OrderInputError("Alamat pengiriman belum lengkap.");

  const products = await loadProducts(); // live table, not the page cache: stock must be exact
  const items = (input.items ?? []).map((item) => {
    const product = products.find((p) => p.id === item.productId && p.visible);
    const quantity = Number(item.quantity);
    if (!product || !item.size || !product.sizes.includes(item.size) || product.soldOut?.includes(item.size)) {
      throw new OrderInputError("Ada produk atau ukuran yang tidak tersedia.");
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new OrderInputError("Jumlah produk tidak valid.");
    return { productId: product.id, size: item.size, quantity, unitPrice: product.price };
  });
  if (!items.length) throw new OrderInputError("Cart kosong.");

  const shippingCost = SHIPPING_COST[shipping];
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const cleanContact: Contact = { name: contact.name, email: contact.email, phone: contact.phone, taxInvoice: Boolean(contact.taxInvoice) };
  const address = shipping === "pickup" ? null : (input.address as Address);

  const client = await db.connect();
  try {
    await client.query("begin");
    const promo = input.promoCode ? await checkPromo({ code: String(input.promoCode), subtotal, userId }, { client, lock: true }) : null;
    const promoCode = promo?.code ?? null;
    const discount = promo ? promoDiscount(promo, subtotal) : 0;
    const total = subtotal - discount + shippingCost;
    const { rows } = await client.query<{ id: string; created_at: Date }>(
      `insert into orders (id, user_id, shipping, payment, contact, address, shipping_cost, promo_code, discount, total)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id, created_at`,
      [newOrderId(new Date()), userId, shipping, input.payment, cleanContact, address, shippingCost, promoCode, discount, total],
    );
    for (const item of items) {
      await client.query(
        "insert into order_items (order_id, product_id, size, quantity, unit_price) values ($1, $2, $3, $4, $5)",
        [rows[0].id, item.productId, item.size, item.quantity, item.unitPrice],
      );
    }
    await client.query("insert into order_events (order_id, status, note) values ($1, 'Dibayar', 'Pesanan dibuat')", [rows[0].id]);
    await client.query("commit");
    return {
      id: rows[0].id, status: "Dibayar", shipping, payment: input.payment, contact: cleanContact, address,
      shippingCost, promoCode, discount, total, courier: null, trackingNumber: null, createdAt: rows[0].created_at.toISOString(), items,
    };
  } catch (error) {
    await client.query("rollback");
    if (error instanceof PromoError) throw new OrderInputError(error.message);
    throw error;
  } finally {
    client.release();
  }
}

const SELECT = `
  select o.id, o.status, o.shipping, o.payment, o.contact, o.address, o.shipping_cost, o.promo_code, o.discount, o.total, o.courier, o.tracking_number, o.created_at,
         coalesce(json_agg(json_build_object('productId', i.product_id, 'size', i.size, 'quantity', i.quantity, 'unitPrice', i.unit_price)
                  order by i.product_id, i.size) filter (where i.order_id is not null), '[]') as items
  from orders o left join order_items i on i.order_id = o.id`;

type Row = {
  id: string; status: OrderStatus; shipping: ShippingId; payment: string; contact: Contact; address: Address | null;
  shipping_cost: number; promo_code: string | null; discount: number; total: number; courier: string | null; tracking_number: string | null; created_at: Date; items: Order["items"];
};

const toOrder = (r: Row): Order => ({
  id: r.id, status: r.status, shipping: r.shipping, payment: r.payment, contact: r.contact, address: r.address,
  shippingCost: r.shipping_cost, promoCode: r.promo_code, discount: r.discount, total: r.total, courier: r.courier, trackingNumber: r.tracking_number,
  createdAt: r.created_at.toISOString(), items: r.items,
});

/** The user's orders, newest first. A new account has none. */
export async function listOrders(userId: string) {
  const { rows } = await db.query<Row>(`${SELECT} where o.user_id = $1 group by o.id order by o.created_at desc`, [userId]);
  return rows.map(toOrder);
}

/** One order, only if it belongs to the user. */
export async function getOrder(userId: string, id: string) {
  const { rows } = await db.query<Row>(`${SELECT} where o.user_id = $1 and o.id = $2 group by o.id`, [userId, id]);
  return rows[0] ? toOrder(rows[0]) : null;
}
