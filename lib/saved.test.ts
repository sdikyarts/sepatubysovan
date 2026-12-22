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

import { getCart, getWishlist, setCart, setWishlist } from "./saved";

beforeEach(() => {
  catalog.loadProducts.mockResolvedValue([makeProduct(), makeProduct({ id: "b" }), makeProduct({ id: "hidden", visible: false })]);
  const db = createFakeDb();
  db.answer((sql) => {
    if (sql.startsWith("select product_id from wishlist")) return { rows: [{ product_id: "mrcx3fd" }, { product_id: "b" }] };
    if (sql.startsWith("select product_id, size")) return { rows: [{ product_id: "b", size: "42", quantity: 3 }] };
    return undefined;
  });
  fake.current = db;
});

const failing = () => fake.current!.answer((sql) => {
  if (sql.startsWith("insert")) throw new Error("boom");
  return undefined;
});

describe("wishlist", () => {
  it("reads product ids", async () => expect(await getWishlist("u1")).toEqual(["mrcx3fd", "b"]));
  it("rejects a non-array", () => expect(setWishlist("u1", "x")).rejects.toThrow(/Wishlist tidak valid/));
  it("rejects unknown products", () => expect(setWishlist("u1", ["zzz"])).rejects.toThrow(/Produk tidak ditemukan/));
  it("rejects more than 200 items", () => expect(setWishlist("u1", Array.from({ length: 201 }, (_, i) => i))).rejects.toThrow(/Produk tidak ditemukan/));
  it("replaces the list in order, deduped, and returns the saved list", async () => {
    const result = await setWishlist("u1", ["b", "mrcx3fd", "b"]);
    const calls = fake.current!.calls;
    expect(calls[1].params).toEqual(["u1", ["b", "mrcx3fd"]]);
    expect(calls.filter((c) => c.sql.startsWith("insert")).map((c) => c.params)).toEqual([["u1", "b"], ["u1", "mrcx3fd"]]);
    expect(fake.current!.statements()).toContain("commit");
    expect(result).toEqual(["mrcx3fd", "b"]);
  });
  it("rolls back on failure", async () => {
    failing();
    await expect(setWishlist("u1", ["b"])).rejects.toThrow("boom");
    expect(fake.current!.statements()).toContain("rollback");
    expect(fake.current!.client.release).toHaveBeenCalled();
  });
});

describe("cart", () => {
  it("reads items", async () => expect(await getCart("u1")).toEqual([{ productId: "b", size: "42", quantity: 3 }]));
  it("rejects a non-array", () => expect(setCart("u1", {})).rejects.toThrow(/Cart tidak valid/));
  it("rejects more than 100 lines", () => expect(setCart("u1", Array(101).fill(null))).rejects.toThrow(/Cart tidak valid/));
  it("rejects unknown sizes", () => expect(setCart("u1", [{ productId: "b", size: "50", quantity: 1 }])).rejects.toThrow(/tidak tersedia/));
  it("rejects a bad quantity", () => expect(setCart("u1", [{ productId: "b", size: "42", quantity: 0 }])).rejects.toThrow(/Jumlah produk/));
  it("merges duplicate lines, caps at 99, drops hidden products and replaces the cart", async () => {
    const items = await setCart("u1", [
      { productId: "b", size: "42", quantity: 60 },
      { productId: "b", size: "42", quantity: 60 },
      { productId: "hidden", size: "42", quantity: 1 },
      { productId: "mrcx3fd", size: "43", quantity: 1 },
    ]);
    expect(items).toEqual([{ productId: "b", size: "42", quantity: 99 }, { productId: "mrcx3fd", size: "43", quantity: 1 }]);
    expect(fake.current!.calls[1]).toEqual({ sql: expect.stringContaining("delete from cart_items"), params: ["u1"] });
    expect(fake.current!.calls.filter((c) => c.sql.startsWith("insert")).map((c) => c.params)).toEqual([["u1", "b", "42", 99], ["u1", "mrcx3fd", "43", 1]]);
  });
  it("rolls back on failure", async () => {
    failing();
    await expect(setCart("u1", [{ productId: "b", size: "42", quantity: 1 }])).rejects.toThrow("boom");
    expect(fake.current!.statements()).toContain("rollback");
  });
});
