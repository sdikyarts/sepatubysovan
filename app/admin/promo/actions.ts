"use server";

import * as promos from "@/lib/admin-promos";
import { requireStaff } from "@/lib/staff";

// Promo code changes. Each checks promos.manage on the server.

export type ActionResult = { ok: true } | { ok: false; error: string };

async function run(fn: (actor: { id: string; name: string }) => Promise<unknown>): Promise<ActionResult> {
  const session = await requireStaff("promos.manage");
  if (session instanceof Response) return { ok: false, error: session.status === 401 ? "Sesi berakhir. Masuk lagi." : "Role Anda tidak bisa mengatur kode promo." };
  try {
    await fn({ id: session.user.id, name: session.user.name });
    return { ok: true };
  } catch (error) {
    if (error instanceof promos.PromoInputError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Perubahan gagal disimpan. Coba lagi." };
  }
}

export async function createPromoAction(input: promos.PromoInput) {
  return run((actor) => promos.createPromo(actor, input));
}
export async function updatePromoAction(code: string, input: promos.PromoInput) {
  return run((actor) => promos.updatePromo(actor, code, input));
}
export async function setPromoActiveAction(code: string, active: boolean) {
  return run((actor) => promos.setPromoActive(actor, code, active));
}
