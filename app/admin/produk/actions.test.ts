// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denied, staffSession } from "@/test/api-helpers";

const m = vi.hoisted(() => {
  class ProductInputError extends Error {}
  return {
    requireStaff: vi.fn(), updateTag: vi.fn(), ProductInputError,
    createProduct: vi.fn(), updateDetails: vi.fn(), updateStock: vi.fn(), setVisible: vi.fn(),
    move: vi.fn(), setImages: vi.fn(), presignPhoto: vi.fn(),
  };
});
vi.mock("next/cache", () => ({ updateTag: m.updateTag }));
vi.mock("@/lib/catalog", () => ({ PRODUCTS_TAG: "products" }));
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-products", () => ({
  ProductInputError: m.ProductInputError, createProduct: m.createProduct, updateDetails: m.updateDetails,
  updateStock: m.updateStock, setVisible: m.setVisible, move: m.move, setImages: m.setImages, presignPhoto: m.presignPhoto,
}));

import * as actions from "./actions";
import type { ProductDetailsInput } from "@/lib/admin-products";

const input = { name: "Sepatu" } as unknown as ProductDetailsInput;

describe("product actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.requireStaff.mockResolvedValue(staffSession);
    for (const fn of [m.updateDetails, m.updateStock, m.setVisible, m.move, m.setImages]) fn.mockResolvedValue(undefined);
  });

  it("asks for a new sign-in when the session is gone", async () => {
    m.requireStaff.mockResolvedValue(denied(401));
    expect(await actions.createProductAction(input)).toEqual({ ok: false, error: "Sesi berakhir. Masuk lagi." });
    expect(m.createProduct).not.toHaveBeenCalled();
    expect(m.updateTag).not.toHaveBeenCalled();
  });

  it("refuses without the permission", async () => {
    m.requireStaff.mockResolvedValue(denied(403));
    expect(await actions.setVisibleAction("p1", false)).toEqual({ ok: false, error: "Role Anda tidak punya izin untuk ini." });
  });

  it.each([
    ["createProductAction", [input, "p1"], "products.edit", "createProduct", [input, "p1"]],
    ["updateDetailsAction", ["p1", input], "products.edit", "updateDetails", ["p1", input]],
    ["updateStockAction", ["p1", ["40"], ["41"]], "products.stock", "updateStock", ["p1", ["40"], ["41"]]],
    ["setVisibleAction", ["p1", true], "products.visibility", "setVisible", ["p1", true]],
    ["moveAction", ["p1", "up"], "products.edit", "move", ["p1", "up"]],
    ["setImagesAction", ["p1", ["a.png"]], "products.photos", "setImages", ["p1", ["a.png"]]],
  ] as const)("%s checks %s and clears the products tag", async (action, args, permission, lib, libArgs) => {
    const result = await (actions[action] as (...a: unknown[]) => Promise<unknown>)(...args);
    expect(result).toMatchObject({ ok: true });
    expect(m.requireStaff).toHaveBeenCalledWith(permission);
    expect(m[lib]).toHaveBeenCalledWith(...libArgs);
    expect(m.updateTag).toHaveBeenCalledWith("products");
  });

  it("returns the created product", async () => {
    m.createProduct.mockResolvedValue({ id: "p9" });
    expect(await actions.createProductAction(input)).toEqual({ ok: true, data: { id: "p9" } });
  });

  it("presigns a photo without clearing the cache", async () => {
    m.presignPhoto.mockResolvedValue({ url: "https://up" });
    expect(await actions.presignPhotoAction("p1", "image/png")).toEqual({ ok: true, data: { url: "https://up" } });
    expect(m.requireStaff).toHaveBeenCalledWith("products.photos");
    expect(m.presignPhoto).toHaveBeenCalledWith("p1", "image/png");
    expect(m.updateTag).not.toHaveBeenCalled();
  });

  it("returns ProductInputError messages", async () => {
    m.updateDetails.mockRejectedValue(new m.ProductInputError("Nama wajib diisi."));
    expect(await actions.updateDetailsAction("p1", input)).toEqual({ ok: false, error: "Nama wajib diisi." });
    expect(m.updateTag).not.toHaveBeenCalled();
  });

  it("hides unexpected errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.move.mockRejectedValue(new Error("db down"));
    expect(await actions.moveAction("p1", "down")).toEqual({ ok: false, error: "Perubahan gagal disimpan. Coba lagi." });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
