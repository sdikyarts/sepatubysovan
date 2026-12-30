import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));
vi.mock("@/lib/storage", () => ({ s3: { fake: "s3" } }));
const presigned = vi.hoisted(() => vi.fn(async () => ({ url: "https://s3.test/product-photos", fields: { key: "k" } })));
vi.mock("@aws-sdk/s3-presigned-post", () => ({ createPresignedPost: presigned }));

import {
  createProduct, getAdminProduct, listAdminProducts, move, photoUrl, presignPhoto, ProductInputError,
  setImages, setVisible, slugify, updateDetails, updateStock,
} from "./admin-products";

process.env.AWS_ENDPOINT_URL_S3 = "https://s3.test";

const valid = { name: "Gel Kayano 14", brand: "ASICS", gender: "Men", price: 1500000, oldPrice: 2000000 };

function shop(handler: Parameters<ReturnType<typeof createFakeDb>["answer"]>[0] = () => undefined) {
  const db = createFakeDb();
  db.answer(handler);
  fake.current = db;
  return db;
}

beforeEach(() => void shop());

describe("slugify", () => {
  it("lowercases, strips accents and joins words with single dashes", () => {
    expect(slugify("  Café Noir -- 2000 ")).toBe("cafe-noir-2000");
  });
  it("caps at 60 characters", () => expect(slugify("a".repeat(80))).toHaveLength(60));
});

describe("photoUrl", () => {
  it("points into the product photo bucket", () => expect(photoUrl("products/x/1.png")).toBe("https://s3.test/product-photos/products/x/1.png"));
});

describe("listAdminProducts", () => {
  const row = {
    id: "a", brand: "B", brand_slug: "b", gender: "Men", name: "A", image: "/home/a.png", images: [], price: 1, old_price: 2,
    sizes: ["42"], sold_out: [], details: [], visible: true, position: 1, updated_at: new Date("2026-01-01T00:00:00Z"),
  };
  beforeEach(() => void shop((sql) => (sql.includes("from products order by") ? { rows: [row, { ...row, id: "b", image: null, images: [] }, { ...row, id: "c", images: ["/x.png"] }] } : undefined)));

  it("maps rows and falls back to the original image when nothing is uploaded", async () => {
    const list = await listAdminProducts();
    expect(list[0]).toMatchObject({ id: "a", brandSlug: "b", oldPrice: 2, soldOut: [], images: ["/home/a.png"], updatedAt: "2026-01-01T00:00:00.000Z" });
    expect(list[1].images).toEqual([]);
    expect(list[2].images).toEqual(["/x.png"]);
  });
  it("finds one product or null", async () => {
    expect((await getAdminProduct("c"))?.id).toBe("c");
    expect(await getAdminProduct("zzz")).toBeNull();
  });
});

describe("product details validation", () => {
  const rejects = (input: object, message: RegExp) => expect(createProduct({ ...valid, ...input })).rejects.toThrow(message);
  it("needs a name", () => rejects({ name: " " }, /Nama produk wajib/));
  it("needs a brand", () => rejects({ brand: "x".repeat(41) }, /Brand wajib/));
  it("needs a known gender", () => rejects({ gender: "Robot" }, /Pilih gender/));
  it("needs a whole price of at least 1.000", () => rejects({ price: 999 }, /minimal 1.000/));
  it("needs an old price not below the price", () => rejects({ oldPrice: 1000 }, /Harga coret/));
  it("limits detail rows to 30", () => rejects({ details: Array.from({ length: 31 }, (_, i) => [`l${i}`, "v"]) }, /Maksimal 30/));
  it("needs both label and value", () => rejects({ details: [["Bahan", ""]] }, /butuh label/));
  it("throws ProductInputError", () => expect(createProduct({})).rejects.toBeInstanceOf(ProductInputError));
});

describe("createProduct", () => {
  it("picks the first free id and inserts a hidden product with cleaned details", async () => {
    const db = shop((sql, params) => (sql.startsWith("select 1 from products") && ["gel-kayano-14", "gel-kayano-14-2"].includes(params[0] as string) ? { rows: [{}] } : undefined));
    const id = await createProduct({ ...valid, price: "1500000", details: [[" Bahan ", " Kulit "], ["", ""]] });
    expect(id).toBe("gel-kayano-14-3");
    const insert = db.calls.at(-1)!;
    expect(insert.sql).toContain("insert into products");
    expect(insert.params).toEqual(["gel-kayano-14-3", "ASICS", "asics", "Men", "Gel Kayano 14", 1500000, 2000000, JSON.stringify([["Bahan", "Kulit"]]), null]);
  });
  it("puts new products first and takes over the sizes of the product it was copied from", async () => {
    const db = shop();
    await createProduct(valid, "mrcx3fd");
    const insert = db.calls.at(-1)!;
    expect(insert.params.at(-1)).toBe("mrcx3fd");
    expect(insert.sql).toContain("select sizes from products where id = $9");
    expect(insert.sql).toContain("min(position)");
  });
  it("uses 'produk' when the name has no slug characters", async () => {
    expect(await createProduct({ ...valid, name: "!!!" })).toBe("produk");
  });
});

describe("updateDetails", () => {
  it("writes the cleaned fields", async () => {
    const db = shop(() => ({ rows: [], rowCount: 1 }));
    await updateDetails("p1", valid);
    expect(db.calls[0].params).toEqual(["p1", "Gel Kayano 14", "ASICS", "asics", "Men", 1500000, 2000000, "[]"]);
  });
  it("reports a missing product", () => expect(updateDetails("nope", valid)).rejects.toThrow(/tidak ditemukan/));
});

describe("updateStock", () => {
  it("dedupes and sorts sizes numerically", async () => {
    const db = shop(() => ({ rows: [], rowCount: 1 }));
    await updateStock("p1", ["43", 42, "42.5", "42"], ["43"]);
    expect(db.calls[0].params).toEqual(["p1", ["42", "42.5", "43"], ["43"]]);
  });
  it("needs at least one size", () => expect(updateStock("p1", "x", [])).rejects.toThrow(/minimal satu ukuran/));
  it("rejects non-EU sizes", () => expect(updateStock("p1", ["XL"], [])).rejects.toThrow(/angka EU/));
  it("sold-out sizes must be sold sizes", () => expect(updateStock("p1", ["42"], ["44"])).rejects.toThrow(/Ukuran habis/));
  it("reports a missing product", () => expect(updateStock("p1", ["42"], null)).rejects.toThrow(/tidak ditemukan/));
});

describe("setVisible", () => {
  it("hides without checks", async () => {
    const db = shop();
    await setVisible("p1", false);
    expect(db.calls).toEqual([{ sql: expect.stringContaining("set visible"), params: ["p1", false] }]);
  });
  it("needs the product to exist", () => expect(setVisible("p1", true)).rejects.toThrow(/tidak ditemukan/));
  it("needs a photo before showing", () => {
    shop(() => ({ rows: [{ n: 0 }] }));
    return expect(setVisible("p1", true)).rejects.toThrow(/minimal satu foto/);
  });
  it("shows a product with photos", async () => {
    const db = shop((sql) => (sql.startsWith("select cardinality") ? { rows: [{ n: 2 }] } : undefined));
    await setVisible("p1", true);
    expect(db.calls.at(-1)!.params).toEqual(["p1", true]);
  });
});

describe("move", () => {
  const order = [{ id: "a", position: 1 }, { id: "b", position: 2 }, { id: "c", position: 3 }];
  beforeEach(() => void shop((sql) => (sql.startsWith("select id, position") ? { rows: order } : undefined)));

  it("swaps with the neighbour above", async () => {
    await move("b", "up");
    const swaps = fake.current!.calls.filter((c) => c.sql.startsWith("update products set position"));
    expect(swaps.map((c) => c.params)).toEqual([["b", 1], ["a", 2]]);
    expect(fake.current!.statements().at(-1)).toBe("commit");
    expect(fake.current!.client.release).toHaveBeenCalled();
  });
  it("does nothing past the end", async () => {
    await move("c", "down");
    expect(fake.current!.calls.filter((c) => c.sql.startsWith("update products set position"))).toHaveLength(0);
  });
  it("rolls back on error", async () => {
    shop((sql) => {
      if (sql.startsWith("select id, position")) throw new Error("boom");
      return undefined;
    });
    await expect(move("a", "down")).rejects.toThrow("boom");
    expect(fake.current!.statements()).toContain("rollback");
    expect(fake.current!.client.release).toHaveBeenCalled();
  });
});

describe("setImages", () => {
  const own = "https://s3.test/product-photos/products/p1/abc.png";
  it("limits to 12 photos", () => expect(setImages("p1", Array.from({ length: 13 }, (_, i) => `/home/${i}.png`))).rejects.toThrow(/Maksimal 12/));
  it("rejects photos from elsewhere", () => expect(setImages("p1", ["https://s3.test/product-photos/products/p2/a.png"])).rejects.toThrow(/Foto tidak valid/));
  it("rejects non-image files", () => expect(setImages("p1", ["https://s3.test/product-photos/products/p1/a.gif"])).rejects.toThrow(/Foto tidak valid/));
  it("reports a missing product", () => expect(setImages("p1", [own])).rejects.toThrow(/tidak ditemukan/));
  it("saves own and catalogue photos, deduped", async () => {
    const db = shop(() => ({ rows: [{ visible: true }] }));
    await setImages("p1", [own, "/home/a.jpg", own]);
    expect(db.calls).toHaveLength(1);
    expect(db.calls[0].params).toEqual(["p1", [own, "/home/a.jpg"]]);
  });
  it("hides a visible product left without photos", async () => {
    const db = shop(() => ({ rows: [{ visible: true }] }));
    await setImages("p1", "not-an-array");
    expect(db.calls[1]).toEqual({ sql: expect.stringContaining("visible = false"), params: ["p1"] });
  });
});

describe("presignPhoto", () => {
  it("accepts only JPEG, PNG and WebP", () => expect(presignPhoto("p1", "image/gif")).rejects.toThrow(/JPEG, PNG, atau WebP/));
  it("needs the product", () => expect(presignPhoto("p1", "image/png")).rejects.toThrow(/tidak ditemukan/));
  it("signs a size- and type-limited upload into the product's folder", async () => {
    shop(() => ({ rows: [{}] }));
    const result = await presignPhoto("p1", "image/webp");
    expect(result.url).toBe("https://s3.test/product-photos");
    expect(result.publicUrl).toMatch(/^https:\/\/s3\.test\/product-photos\/products\/p1\/[\w-]+\.webp$/);
    expect(presigned).toHaveBeenCalledWith({ fake: "s3" }, expect.objectContaining({
      Bucket: "product-photos",
      Conditions: [["content-length-range", 1, 5 * 1024 * 1024], ["eq", "$Content-Type", "image/webp"]],
    }));
  });
});
