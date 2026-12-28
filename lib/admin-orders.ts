import "server-only";
import { containsPattern, db } from "@/lib/db";
import { canCancel, nextStatus, needsTracking, ORDER_STATUSES, NEEDS_ACTION, type OrderStatus } from "@/lib/order-flow";
import type { Order } from "@/lib/orders";
import { can, type StaffAccess } from "@/lib/permissions";

// Staff-side order queries and status changes. Every mutation re-checks permission and the
// flow rules on the server, and only applies if the order is still in the status the staff
// member was looking at (so two people can't process the same order twice).

export class OrderActionError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export type AdminOrderRow = {
  id: string;
  status: OrderStatus;
  shipping: Order["shipping"];
  customerName: string;
  customerEmail: string;
  total: number;
  itemCount: number;
  createdAt: string;
};

export type OrderEvent = { status: OrderStatus; note: string | null; actorName: string | null; createdAt: string };

export type AdminOrder = Order & {
  updatedAt: string;
  account: { id: string; name: string; email: string };
  events: OrderEvent[];
};

const LIST_LIMIT = 100;

export async function listAdminOrders({ status, q }: { status?: string; q?: string }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) {
    params.push(status);
    where.push(`o.status = $${params.length}`);
  }
  const search = q?.trim();
  if (search) {
    params.push(containsPattern(search));
    const p = `$${params.length}`;
    where.push(`(o.id ilike ${p} or o.contact->>'name' ilike ${p} or o.contact->>'email' ilike ${p} or u.email ilike ${p} or u.name ilike ${p})`);
  }
  params.push(LIST_LIMIT);
  const { rows } = await db.query<{
    id: string; status: OrderStatus; shipping: Order["shipping"]; customer_name: string; customer_email: string;
    total: number; item_count: number; created_at: Date;
  }>(
    `select o.id, o.status, o.shipping, o.total, o.created_at,
            coalesce(u.name, o.contact->>'name') as customer_name,
            coalesce(u.email, o.contact->>'email') as customer_email,
            (select coalesce(sum(i.quantity), 0)::int from order_items i where i.order_id = o.id) as item_count
     from orders o left join neon_auth."user" u on u.id::text = o.user_id
     ${where.length ? `where ${where.join(" and ")}` : ""}
     order by o.created_at desc
     limit $${params.length}`,
    params,
  );
  return rows.map<AdminOrderRow>((r) => ({
    id: r.id, status: r.status, shipping: r.shipping, customerName: r.customer_name, customerEmail: r.customer_email,
    total: r.total, itemCount: r.item_count, createdAt: r.created_at.toISOString(),
  }));
}

/** Orders per status, for the filter tabs and the sidebar "needs action" count. */
export async function countOrdersByStatus() {
  const { rows } = await db.query<{ status: OrderStatus; n: number }>("select status, count(*)::int as n from orders group by status");
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const r of rows) counts[r.status] = r.n;
  return counts;
}

export async function countNeedsAction() {
  const { rows } = await db.query<{ n: number }>("select count(*)::int as n from orders where status = any($1)", [NEEDS_ACTION]);
  return rows[0].n;
}

export async function getAdminOrder(id: string): Promise<AdminOrder | null> {
  const { rows } = await db.query(
    `select o.*, u.id as account_id, u.name as account_name, u.email as account_email,
            coalesce((select json_agg(json_build_object('productId', i.product_id, 'size', i.size, 'quantity', i.quantity, 'unitPrice', i.unit_price)
                      order by i.product_id, i.size) from order_items i where i.order_id = o.id), '[]') as items,
            coalesce((select json_agg(json_build_object('status', e.status, 'note', e.note, 'actorName', e.actor_name, 'createdAt', e.created_at)
                      order by e.created_at) from order_events e where e.order_id = o.id), '[]') as events
     from orders o left join neon_auth."user" u on u.id::text = o.user_id
     where o.id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id, status: r.status, shipping: r.shipping, payment: r.payment, contact: r.contact, address: r.address,
    shippingCost: r.shipping_cost, promoCode: r.promo_code, discount: r.discount, total: r.total, courier: r.courier, trackingNumber: r.tracking_number,
    createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(), items: r.items,
    account: { id: r.account_id ?? r.user_id, name: r.account_name ?? r.contact.name, email: r.account_email ?? r.contact.email },
    events: r.events,
  };
}

type Actor = { id: string; name: string; access: StaffAccess };

/**
 * Moves an order to `to`. `from` is the status the staff member saw; if the order has moved
 * on since, nothing changes and they are asked to reload.
 */
export async function changeOrderStatus(
  actor: Actor,
  id: string,
  input: { from?: string; to?: string; courier?: string; trackingNumber?: string; note?: string },
) {
  const order = await getAdminOrder(id);
  if (!order) throw new OrderActionError("Pesanan tidak ditemukan.", 404);
  if (input.from !== order.status) throw new OrderActionError("Status pesanan sudah berubah. Muat ulang halaman.", 409);

  const to = input.to as OrderStatus;
  assertStepAllowed(actor, order, to);
  const { courier, trackingNumber } = trackingFor(actor, order, to, input);
  const note = input.note?.trim().slice(0, 300) || null;
  await saveStatusChange(actor, order, to, { courier, trackingNumber, note });
  return getAdminOrder(id);
}

/** Cancelling needs orders.cancel and a cancellable status; other moves must follow the shipping flow. */
function assertStepAllowed(actor: Actor, order: AdminOrder, to: OrderStatus) {
  if (to === "Dibatalkan") {
    if (!can(actor.access, "orders.cancel")) throw new OrderActionError("Role Anda tidak bisa membatalkan pesanan.", 403);
    if (!canCancel(order.status)) throw new OrderActionError(`Pesanan berstatus ${order.status} tidak bisa dibatalkan.`);
    return;
  }
  if (!can(actor.access, "orders.update_status")) throw new OrderActionError("Role Anda tidak bisa mengubah status pesanan.", 403);
  if (to !== nextStatus(order.shipping, order.status)) throw new OrderActionError("Langkah status ini tidak sesuai alur pengiriman pesanan.");
}

/** Courier and tracking number to store: required (and checked) when the order ships, otherwise kept as is. */
function trackingFor(actor: Actor, order: AdminOrder, to: OrderStatus, input: { courier?: string; trackingNumber?: string }) {
  if (!needsTracking(to)) return { courier: order.courier, trackingNumber: order.trackingNumber };
  if (!can(actor.access, "orders.edit_tracking")) throw new OrderActionError("Role Anda tidak bisa mengisi kurir dan nomor resi.", 403);
  const courier = input.courier?.trim() ?? "";
  const trackingNumber = input.trackingNumber?.trim() ?? "";
  if (!courier || !trackingNumber) throw new OrderActionError("Isi nama kurir dan nomor resi untuk menandai pesanan dikirim.");
  if (courier.length > 60 || trackingNumber.length > 60) throw new OrderActionError("Nama kurir dan nomor resi maksimal 60 karakter.");
  return { courier, trackingNumber };
}

/** Updates the order and logs the event in one transaction; fails if someone else moved it first. */
async function saveStatusChange(
  actor: Actor,
  order: AdminOrder,
  to: OrderStatus,
  { courier, trackingNumber, note }: { courier: string | null; trackingNumber: string | null; note: string | null },
) {
  const client = await db.connect();
  try {
    await client.query("begin");
    const updated = await client.query(
      "update orders set status = $1, courier = $2, tracking_number = $3, updated_at = now() where id = $4 and status = $5",
      [to, courier, trackingNumber, order.id, order.status],
    );
    if (updated.rowCount !== 1) throw new OrderActionError("Status pesanan sudah berubah. Muat ulang halaman.", 409);
    // Shipping events record courier and tracking number ahead of the staff note.
    const eventNote = needsTracking(to) ? [courier, trackingNumber, note].filter(Boolean).join(" · ") : note;
    await client.query(
      "insert into order_events (order_id, status, note, actor_user_id, actor_name) values ($1, $2, $3, $4, $5)",
      [order.id, to, eventNote, actor.id, actor.name],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Corrects the courier / tracking number on an order that is already Dikirim. */
export async function updateTracking(actor: Actor, id: string, input: { courier?: string; trackingNumber?: string }) {
  if (!can(actor.access, "orders.edit_tracking")) throw new OrderActionError("Role Anda tidak bisa mengisi kurir dan nomor resi.", 403);
  const courier = input.courier?.trim() ?? "";
  const trackingNumber = input.trackingNumber?.trim() ?? "";
  if (!courier || !trackingNumber) throw new OrderActionError("Isi nama kurir dan nomor resi.");
  if (courier.length > 60 || trackingNumber.length > 60) throw new OrderActionError("Nama kurir dan nomor resi maksimal 60 karakter.");

  const client = await db.connect();
  try {
    await client.query("begin");
    const updated = await client.query(
      "update orders set courier = $1, tracking_number = $2, updated_at = now() where id = $3 and status = 'Dikirim'",
      [courier, trackingNumber, id],
    );
    if (updated.rowCount !== 1) throw new OrderActionError("Resi hanya bisa diubah saat pesanan berstatus Dikirim.", 409);
    await client.query(
      "insert into order_events (order_id, status, note, actor_user_id, actor_name) values ($1, 'Dikirim', $2, $3, $4)",
      [id, `Resi diubah: ${courier} · ${trackingNumber}`, actor.id, actor.name],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  return getAdminOrder(id);
}
