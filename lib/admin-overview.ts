import "server-only";
import { db } from "@/lib/db";

// Overview numbers for the admin Beranda (overview.view). Every figure is counted live from
// Postgres; "today" and "this month" are Jakarta time (WIB). Cancelled orders don't count as sales.

export type Overview = {
  needsAction: { dibayar: number; dikemas: number };
  today: { orders: number; revenue: number };
  month: { orders: number; revenue: number };
  soldOut: { id: string; name: string; sizes: string[]; allSoldOut: boolean }[];
  hidden: { id: string; name: string; hasPhoto: boolean }[];
};

export async function getOverview(): Promise<Overview> {
  const [actions, sales, soldOut, hidden] = await Promise.all([
    db.query<{ status: string; n: number }>(
      "select status, count(*)::int as n from orders where status in ('Dibayar', 'Dikemas') group by status",
    ),
    db.query<{ today_orders: number; today_revenue: string; month_orders: number; month_revenue: string }>(
      `with o as (
         select total, (created_at at time zone 'Asia/Jakarta') as local
         from orders where status <> 'Dibatalkan'
       ), now_local as (select (now() at time zone 'Asia/Jakarta') as t)
       select count(*) filter (where local::date = (select t::date from now_local))::int as today_orders,
              coalesce(sum(total) filter (where local::date = (select t::date from now_local)), 0)::bigint as today_revenue,
              count(*) filter (where date_trunc('month', local) = date_trunc('month', (select t from now_local)))::int as month_orders,
              coalesce(sum(total) filter (where date_trunc('month', local) = date_trunc('month', (select t from now_local))), 0)::bigint as month_revenue
       from o`,
    ),
    db.query<{ id: string; name: string; sold_out: string[]; sizes: string[] }>(
      "select id, name, sold_out, sizes from products where cardinality(sold_out) > 0 and visible order by position",
    ),
    db.query<{ id: string; name: string; n: number }>(
      "select id, name, cardinality(images)::int as n from products where not visible order by position",
    ),
  ]);
  const count = (status: string) => actions.rows.find((r) => r.status === status)?.n ?? 0;
  const s = sales.rows[0];
  return {
    needsAction: { dibayar: count("Dibayar"), dikemas: count("Dikemas") },
    today: { orders: s.today_orders, revenue: Number(s.today_revenue) },
    month: { orders: s.month_orders, revenue: Number(s.month_revenue) },
    soldOut: soldOut.rows.map((r) => ({ id: r.id, name: r.name, sizes: r.sold_out, allSoldOut: r.sizes.every((x) => r.sold_out.includes(x)) })),
    hidden: hidden.rows.map((r) => ({ id: r.id, name: r.name, hasPhoto: r.n > 0 })),
  };
}
