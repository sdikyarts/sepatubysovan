import { expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));
const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);

import { getCatalog, loadProducts, PRODUCTS_TAG } from "./catalog";

const row = { id: "a", brand: "B", brand_slug: "b", gender: "Men", name: "A", image: "/home/a.png", images: [], price: 1, old_price: 2, sizes: ["42"], sold_out: ["42"], details: [["x", "y"]], visible: false };

function seed() {
  const db = createFakeDb();
  db.answer(() => ({ rows: [row, { ...row, id: "b", image: "", images: [] }, { ...row, id: "c", images: ["/u.png"] }] }));
  fake.current = db;
}

it("maps product rows, falling back to the original image", async () => {
  seed();
  const [a, b, c] = await loadProducts();
  expect(a).toEqual({ id: "a", brand: "B", brandSlug: "b", gender: "Men", name: "A", image: "/home/a.png", images: ["/home/a.png"], price: 1, oldPrice: 2, sizes: ["42"], soldOut: ["42"], details: [["x", "y"]], visible: false });
  expect(b.images).toEqual([]);
  expect(c.images).toEqual(["/u.png"]);
});

it("tags the cached catalogue so admin edits can refresh it", async () => {
  seed();
  expect(await getCatalog()).toHaveLength(3);
  expect(cache.cacheTag).toHaveBeenCalledWith(PRODUCTS_TAG);
  expect(cache.cacheLife).toHaveBeenCalledWith("hours");
});
