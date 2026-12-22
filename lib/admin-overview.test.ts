import { expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));

import { getOverview } from "./admin-overview";

it("summarises actions, sales, sold-out and hidden products", async () => {
  const db = createFakeDb();
  db.answer((sql) => {
    if (sql.startsWith("select status")) return { rows: [{ status: "Dikemas", n: 4 }] };
    if (sql.includes("today_orders")) return { rows: [{ today_orders: 2, today_revenue: "300000", month_orders: 9, month_revenue: "1200000" }] };
    if (sql.includes("cardinality(sold_out)")) return { rows: [
      { id: "a", name: "A", sold_out: ["42"], sizes: ["42", "43"] },
      { id: "b", name: "B", sold_out: ["42", "43"], sizes: ["42", "43"] },
    ] };
    if (sql.includes("not visible")) return { rows: [{ id: "c", name: "C", n: 0 }, { id: "d", name: "D", n: 3 }] };
    return undefined;
  });
  fake.current = db;
  expect(await getOverview()).toEqual({
    needsAction: { dibayar: 0, dikemas: 4 },
    today: { orders: 2, revenue: 300000 },
    month: { orders: 9, revenue: 1200000 },
    soldOut: [{ id: "a", name: "A", sizes: ["42"], allSoldOut: false }, { id: "b", name: "B", sizes: ["42", "43"], allSoldOut: true }],
    hidden: [{ id: "c", name: "C", hasPhoto: false }, { id: "d", name: "D", hasPhoto: true }],
  });
});
