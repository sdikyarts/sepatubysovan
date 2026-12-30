"use server";

import { updateTag } from "next/cache";
import * as products from "@/lib/admin-products";
import { PRODUCTS_TAG } from "@/lib/catalog";
import type { Permission } from "@/lib/permissions";
import { requireStaff } from "@/lib/staff";

// Product editor mutations. Each checks its permission on the server, then clears the
// "products" cache tag so the storefront shows the change on the next request.

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(permission: Permission, fn: () => Promise<T>, refresh = true): Promise<ActionResult<T>> {
  const staff = await requireStaff(permission);
  if (staff instanceof Response) return { ok: false, error: staff.status === 401 ? "Sesi berakhir. Masuk lagi." : "Role Anda tidak punya izin untuk ini." };
  try {
    const data = await fn();
    if (refresh) updateTag(PRODUCTS_TAG);
    return { ok: true, data };
  } catch (error) {
    if (error instanceof products.ProductInputError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Perubahan gagal disimpan. Coba lagi." };
  }
}

export async function createProductAction(input: products.ProductDetailsInput, copiedFrom?: string) {
  return run("products.edit", () => products.createProduct(input, copiedFrom));
}

export async function updateDetailsAction(id: string, input: products.ProductDetailsInput) {
  return run("products.edit", () => products.updateDetails(id, input).then(() => null));
}

export async function updateStockAction(id: string, sizes: string[], soldOut: string[]) {
  return run("products.stock", () => products.updateStock(id, sizes, soldOut).then(() => null));
}

export async function setVisibleAction(id: string, visible: boolean) {
  return run("products.visibility", () => products.setVisible(id, visible).then(() => null));
}

export async function moveAction(id: string, direction: "up" | "down") {
  return run("products.edit", () => products.move(id, direction).then(() => null));
}

export async function setImagesAction(id: string, images: string[]) {
  return run("products.photos", () => products.setImages(id, images).then(() => null));
}

/** Signed upload form only; nothing changes until setImagesAction adds the photo. */
export async function presignPhotoAction(id: string, contentType: string) {
  return run("products.photos", () => products.presignPhoto(id, contentType), false);
}
