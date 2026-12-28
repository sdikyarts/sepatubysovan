import { describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
  containsPattern: (t: string) => `%${t}%`,
}));

import { countNeedsAction, countOrdersByStatus, getAdminOrder, listAdminOrders } from "./admin-orders";

function seed(handler: Parameters<ReturnType<typeof createFakeDb>["answer"]>[0]) {
  const db = createFakeDb();
  db.answer(handler);
  fake.current = db;
  return db;
}

describe("listAdminOrders", () => {
  const row = { id: "SBS-1", status: "Dibayar", shipping: "reguler", customer_name: "Ani", customer_email: "a@t.com", total: 10, item_count: 2, created_at: new Date("2026-12-01T00:00:00Z") };
  it("maps rows with no filters", async () => {
    const db = seed(() => ({ rows: [row] }));
    expect(await listAdminOrders({})).toEqual([{ id: "SBS-1", status: "Dibayar", shipping: "reguler", customerName: "Ani", customerEmail: "a@t.com", total: 10, itemCount: 2, createdAt: "2026-12-01T00:00:00.000Z" }]);
    expect(db.calls[0].params).toEqual([100]);
    expect(db.calls[0].sql).not.toContain("where o.");
  });
  it("filters by a known status and searches", async () => {
    const db = seed(() => undefined);
    await listAdminOrders({ status: "Dikirim", q: " ani " });
    expect(db.calls[0].params).toEqual(["Dikirim", "%ani%", 100]);
    expect(db.statements()[0]).toContain("where o.status = $1 and (o.id ilike $2");
    expect(db.statements()[0]).toContain("limit $3");
  });
  it("ignores an unknown status", async () => {
    const db = seed(() => undefined);
    await listAdminOrders({ status: "Hilang", q: "  " });
    expect(db.calls[0].params).toEqual([100]);
  });
});

it("counts orders per status, zero for missing ones", async () => {
  seed(() => ({ rows: [{ status: "Dikemas", n: 3 }, { status: "Selesai", n: 1 }] }));
  expect(await countOrdersByStatus()).toEqual({ Dibayar: 0, Dikemas: 3, Dikirim: 0, "Siap Diambil": 0, Selesai: 1, Dibatalkan: 0 });
});

it("counts orders that need action", async () => {
  const db = seed(() => ({ rows: [{ n: 5 }] }));
  expect(await countNeedsAction()).toBe(5);
  expect(db.calls[0].params).toEqual([["Dibayar", "Dikemas"]]);
});

describe("getAdminOrder", () => {
  const contact = { name: "Tamu", email: "tamu@t.com", phone: "1", taxInvoice: false };
  const row = {
    id: "SBS-1", user_id: "u-old", status: "Dikirim", shipping: "express", payment: "bca", contact, address: null, shipping_cost: 25000, promo_code: null, discount: 0,
    total: 9, courier: "JNE", tracking_number: "X1", created_at: new Date("2026-12-01T00:00:00Z"), updated_at: new Date("2026-12-02T00:00:00Z"),
    items: [{ productId: "a", size: "42", quantity: 1, unitPrice: 9 }], events: [{ status: "Dibayar", note: null, actorName: null, createdAt: "x" }],
    account_id: null, account_name: null, account_email: null,
  };
  it("is null when missing", async () => {
    seed(() => undefined);
    expect(await getAdminOrder("x")).toBeNull();
  });
  it("maps the order and falls back to the checkout contact for a deleted account", async () => {
    seed(() => ({ rows: [row] }));
    expect(await getAdminOrder("SBS-1")).toEqual({
      id: "SBS-1", status: "Dikirim", shipping: "express", payment: "bca", contact, address: null, shippingCost: 25000, promoCode: null, discount: 0, total: 9,
      courier: "JNE", trackingNumber: "X1", createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-02T00:00:00.000Z",
      items: row.items, events: row.events, account: { id: "u-old", name: "Tamu", email: "tamu@t.com" },
    });
  });
  it("uses the account when it exists", async () => {
    seed(() => ({ rows: [{ ...row, account_id: "u1", account_name: "Ani", account_email: "ani@t.com" }] }));
    expect((await getAdminOrder("SBS-1"))!.account).toEqual({ id: "u1", name: "Ani", email: "ani@t.com" });
  });
});
