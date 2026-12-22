import { describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
  containsPattern: (t: string) => `%${t}%`,
}));

import { getCustomer, listCustomers } from "./admin-customers";

const row = { id: "u1", name: "Ani", email: "ani@test.com", created_at: new Date("2026-02-01T00:00:00Z"), phone: null, order_count: 2, total_spent: "350000", staff_role: null };

function shop(handler: Parameters<ReturnType<typeof createFakeDb>["answer"]>[0]) {
  const db = createFakeDb();
  db.answer(handler);
  fake.current = db;
  return db;
}

describe("listCustomers", () => {
  it("lists customers with the total count", async () => {
    const db = shop((sql) => (sql.includes("count(*)::int as n") ? { rows: [{ n: 7 }] } : { rows: [row] }));
    const result = await listCustomers();
    expect(result).toEqual({ total: 7, customers: [{ id: "u1", name: "Ani", email: "ani@test.com", phone: null, createdAt: "2026-02-01T00:00:00.000Z", orderCount: 2, totalSpent: 350000, staffRole: null }] });
    expect(db.calls[0].params).toEqual([100]);
    expect(db.calls[0].sql).not.toContain("ilike");
  });
  it("searches name, email and phone", async () => {
    const db = shop((sql) => (sql.includes("count(*)::int as n") ? { rows: [{ n: 1 }] } : { rows: [] }));
    await listCustomers("  ani ");
    expect(db.calls[0].params).toEqual(["%ani%", 100]);
    expect(db.calls[0].sql).toContain("p.phone ilike $1");
    expect(db.calls[0].sql).toContain("limit $2");
  });
});

describe("getCustomer", () => {
  it("returns null for an unknown id", async () => {
    shop(() => undefined);
    expect(await getCustomer("x")).toBeNull();
  });
  it("returns the customer, their orders and the latest address", async () => {
    const address = { street: "Jl. A", province: "P", city: "C", district: "D", postalCode: "1", note: "" };
    shop((sql) => {
      if (sql.includes("from orders o where")) return { rows: [
        { id: "o2", status: "Dibayar", shipping: "pickup", total: 100, created_at: new Date("2026-03-02T00:00:00Z"), item_count: 1, address: null },
        { id: "o1", status: "Selesai", shipping: "reguler", total: 200, created_at: new Date("2026-03-01T00:00:00Z"), item_count: 3, address },
      ] };
      return { rows: [{ ...row, staff_role: "Owner" }] };
    });
    const result = await getCustomer("u1");
    expect(result!.customer.staffRole).toBe("Owner");
    expect(result!.orders[1]).toEqual({ id: "o1", status: "Selesai", shipping: "reguler", total: 200, itemCount: 3, createdAt: "2026-03-01T00:00:00.000Z" });
    expect(result!.lastAddress).toEqual(address);
  });
  it("has no address when every order is pick-up", async () => {
    shop((sql) => (sql.includes("from orders o where") ? { rows: [] } : { rows: [row] }));
    expect((await getCustomer("u1"))!.lastAddress).toBeNull();
  });
});
