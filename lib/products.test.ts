import { describe, expect, it } from "vitest";
import { makeProduct } from "@/test/fixtures";
import { findProduct, formatIdr, productHref, searchProducts } from "./products";

const catalogue = [
  makeProduct(),
  makeProduct({ id: "cielo", brand: "HOKA", brandSlug: "hoka", name: "U CIELO X1 2.0" }),
  makeProduct({ id: "ps", brand: "Puma", brandSlug: "puma", gender: "Women", name: "PUMA X PLAYSTATION" }),
];

describe("formatIdr", () => {
  it("uses Indonesian grouping with two decimals", () => {
    expect(formatIdr(1789000)).toBe("1.789.000,00");
    expect(formatIdr(0)).toBe("0,00");
  });
});

describe("productHref", () => {
  it("builds /produk/brand/gender/id", () => {
    expect(productHref(catalogue[0])).toBe("/produk/new-balance/men/mrcx3fd");
  });
});

describe("findProduct", () => {
  it("matches brand, gender and id together", () => {
    expect(findProduct(catalogue, "hoka", "men", "cielo")?.name).toBe("U CIELO X1 2.0");
    expect(findProduct(catalogue, "hoka", "women", "cielo")).toBeUndefined();
  });
});

describe("searchProducts", () => {
  it("matches every word across brand, gender and name, ignoring case", () => {
    expect(searchProducts("hoka", catalogue).map((p) => p.id)).toEqual(["cielo"]);
    expect(searchProducts("  puma   women ", catalogue).map((p) => p.id)).toEqual(["ps"]);
    expect(searchProducts("puma hoka", catalogue)).toEqual([]); // every word must match
  });

  it("returns everything for an empty query", () => {
    expect(searchProducts("   ", catalogue)).toHaveLength(3);
  });
});
