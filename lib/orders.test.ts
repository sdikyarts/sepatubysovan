import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";
import { makeProduct } from "@/test/fixtures";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));
const catalog = vi.hoisted(() => ({ loadProducts: vi.fn() }));
vi.mock("@/lib/catalog", () => catalog);

import { createOrder, getOrder, listOrders, OrderInputError } from "./orders";

const contact = { name: "Ani", email: "ani@test.com", phone: "0812", taxInvoice: undefined };
const address = { street: "Jl. Merdeka 1", province: "Jateng", city: "Semarang", district: "X", postalCode: "50000", note: "" };
const base = { items: [{ productId: "mrcx3fd", size: "42", quantity: 2 }], shipping: "express", payment: "bca", contact, address };

beforeEach(() => {
  catalog.loadProducts.mockResolvedValue([
    makeProduct(),
    makeProduct({ id: "hidden", visible: false }),
    makeProduct({ id: "habis", soldOut: ["42"] }),
  ]);
  const db = createFakeDb();
  db.answer((sql, params) => (sql.includes("insert into orders") ? { rows: [{ id: params[0], created_at: new Date("2026-12-01T00:00:00Z") }] } : undefined));
  fake.current = db;
});

describe("createOrder validation", () => {
  const rejects = (patch: object, message: RegExp) => expect(createOrder("u1", { ...base, ...patch })).rejects.toThrow(message);
  it("rejects unknown shipping", () => rejects({ shipping: "drone" }, /Tipe pengiriman/));
  it("rejects unknown payment", () => rejects({ payment: "paypal" }, /Metode pembayaran/));
  it("needs full contact details", () => rejects({ contact: { name: "Ani" } }, /Detail kontak/));
  it("needs an address unless picking up", () => rejects({ address: null }, /Alamat pengiriman/));
  it("rejects hidden products", () => rejects({ items: [{ productId: "hidden", size: "42", quantity: 1 }] }, /tidak tersedia/));
  it("rejects sold-out sizes", () => rejects({ items: [{ productId: "habis", size: "42", quantity: 1 }] }, /tidak tersedia/));
  it("rejects sizes the product lacks", () => rejects({ items: [{ productId: "mrcx3fd", size: "50", quantity: 1 }] }, /tidak tersedia/));
  it("rejects a bad quantity", () => rejects({ items: [{ productId: "mrcx3fd", size: "42", quantity: 100 }] }, /Jumlah produk/));
  it("rejects an empty cart", () => rejects({ items: undefined }, /Cart kosong/));
  it("throws OrderInputError", () => expect(createOrder("u1", {})).rejects.toBeInstanceOf(OrderInputError));
});

describe("createOrder", () => {
  it("prices from the catalogue, adds shipping and writes order, items and first event", async () => {
    const order = await createOrder("u1", base);
    expect(order).toMatchObject({
      status: "Dibayar", shipping: "express", shippingCost: 25000, total: 1789000 * 2 + 25000, address,
      contact: { ...contact, taxInvoice: false }, courier: null, trackingNumber: null, createdAt: "2026-12-01T00:00:00.000Z",
      items: [{ productId: "mrcx3fd", size: "42", quantity: 2, unitPrice: 1789000 }],
    });
    expect(order.id).toMatch(/^SBS-\d{8}-\d{4}$/);
    const s = fake.current!.statements();
    expect(s[0]).toBe("begin");
    expect(s.at(-1)).toBe("commit");
    expect(fake.current!.calls[2].params).toEqual([order.id, "mrcx3fd", "42", 2, 1789000]);
    expect(fake.current!.calls[3]).toEqual({ sql: expect.stringContaining("order_events"), params: [order.id] });
    expect(fake.current!.client.release).toHaveBeenCalled();
  });
  it("stores no address and no shipping cost for pick-up", async () => {
    const order = await createOrder("u1", { ...base, shipping: "pickup", address: undefined });
    expect(order.address).toBeNull();
    expect(order.total).toBe(1789000 * 2);
  });
  it("rolls back when a write fails", async () => {
    fake.current!.answer((sql) => {
      if (sql.includes("insert into orders")) throw new Error("db down");
      return undefined;
    });
    await expect(createOrder("u1", base)).rejects.toThrow("db down");
    expect(fake.current!.statements()).toContain("rollback");
    expect(fake.current!.client.release).toHaveBeenCalled();
  });
});

describe("reading orders", () => {
  const row = {
    id: "SBS-1", status: "Dikirim", shipping: "reguler", payment: "ovo", contact, address, shipping_cost: 0, total: 5,
    courier: "JNE", tracking_number: "123", created_at: new Date("2026-12-02T00:00:00Z"), items: [],
  };
  it("lists the user's orders", async () => {
    fake.current!.answer(() => ({ rows: [row] }));
    const [o] = await listOrders("u1");
    expect(o).toEqual({ id: "SBS-1", status: "Dikirim", shipping: "reguler", payment: "ovo", contact, address, shippingCost: 0, total: 5, courier: "JNE", trackingNumber: "123", createdAt: "2026-12-02T00:00:00.000Z", items: [] });
    expect(fake.current!.calls[0].params).toEqual(["u1"]);
  });
  it("gets one order scoped to the user", async () => {
    fake.current!.answer(() => ({ rows: [row] }));
    expect((await getOrder("u1", "SBS-1"))!.id).toBe("SBS-1");
    expect(fake.current!.calls[0].params).toEqual(["u1", "SBS-1"]);
  });
  it("returns null for someone else's order", async () => {
    fake.current!.answer(() => ({ rows: [] }));
    expect(await getOrder("u1", "SBS-1")).toBeNull();
  });
});
