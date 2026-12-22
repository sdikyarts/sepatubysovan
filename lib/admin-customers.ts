import "server-only";
import { db } from "@/lib/db";
import type { AdminOrderRow } from "@/lib/admin-orders";
import type { Address } from "@/lib/orders";

// Read-only customer data for staff with customers.view. Accounts themselves stay managed by
// Neon Auth (Better Auth); nothing here writes.

export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number; // paid orders, cancelled ones excluded
  staffRole: string | null;
};

const LIMIT = 100;

const SELECT = `
  select u.id::text as id, u.name, u.email, u."createdAt" as created_at, p.phone,
         count(o.id)::int as order_count,
         coalesce(sum(o.total) filter (where o.status <> 'Dibatalkan'), 0)::bigint as total_spent,
         r.name as staff_role
  from neon_auth."user" u
  left join customer_profiles p on p.user_id = u.id::text
  left join orders o on o.user_id = u.id::text
  left join staff_members s on s.user_id = u.id::text
  left join roles r on r.id = s.role_id`;

type Row = { id: string; name: string; email: string; created_at: Date; phone: string | null; order_count: number; total_spent: string; staff_role: string | null };

const toRow = (r: Row): CustomerRow => ({
  id: r.id, name: r.name, email: r.email, phone: r.phone, createdAt: new Date(r.created_at).toISOString(),
  orderCount: r.order_count, totalSpent: Number(r.total_spent), staffRole: r.staff_role,
});

export async function listCustomers(q?: string) {
  const params: unknown[] = [];
  let where = "";
  const search = q?.trim();
  if (search) {
    params.push(`%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where = `where u.name ilike $1 or u.email ilike $1 or p.phone ilike $1`;
  }
  params.push(LIMIT);
  const { rows } = await db.query<Row>(
    `${SELECT} ${where} group by u.id, p.phone, r.name order by u."createdAt" desc limit $${params.length}`,
    params,
  );
  const { rows: count } = await db.query<{ n: number }>(`select count(*)::int as n from neon_auth."user"`);
  return { customers: rows.map(toRow), total: count[0].n };
}

export async function getCustomer(id: string) {
  const { rows } = await db.query<Row>(`${SELECT} where u.id::text = $1 group by u.id, p.phone, r.name`, [id]);
  if (!rows[0]) return null;
  const { rows: orderRows } = await db.query<{ id: string; status: AdminOrderRow["status"]; shipping: AdminOrderRow["shipping"]; total: number; created_at: Date; item_count: number; address: Address | null }>(
    `select o.id, o.status, o.shipping, o.total, o.created_at, o.address,
            (select coalesce(sum(i.quantity), 0)::int from order_items i where i.order_id = o.id) as item_count
     from orders o where o.user_id = $1 order by o.created_at desc`,
    [id],
  );
  return {
    customer: toRow(rows[0]),
    orders: orderRows.map((o) => ({ id: o.id, status: o.status, shipping: o.shipping, total: o.total, itemCount: o.item_count, createdAt: o.created_at.toISOString() })),
    lastAddress: orderRows.find((o) => o.address)?.address ?? null,
  };
}
