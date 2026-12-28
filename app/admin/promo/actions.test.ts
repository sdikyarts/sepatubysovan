import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  requireStaff: vi.fn(), createPromo: vi.fn(), updatePromo: vi.fn(), setPromoActive: vi.fn(), PromoInputError: class extends Error {},
}));
vi.mock("@/lib/staff", () => ({ requireStaff: m.requireStaff }));
vi.mock("@/lib/admin-promos", () => m);

import type { PromoInput } from "@/lib/admin-promos";
import { createPromoAction, setPromoActiveAction, updatePromoAction } from "./actions";

const input = { code: "HEMAT" } as PromoInput;
const actor = { id: "u1", name: "Rina" };

beforeEach(() => {
  vi.resetAllMocks();
  m.requireStaff.mockResolvedValue({ user: { ...actor, email: "r@t.com" }, access: {} });
});

it("needs promos.manage and passes on who did it", async () => {
  expect(await createPromoAction(input)).toEqual({ ok: true });
  expect(await updatePromoAction("HEMAT", input)).toEqual({ ok: true });
  expect(await setPromoActiveAction("HEMAT", false)).toEqual({ ok: true });
  expect(m.requireStaff).toHaveBeenCalledWith("promos.manage");
  expect(m.createPromo).toHaveBeenCalledWith(actor, input);
  expect(m.updatePromo).toHaveBeenCalledWith(actor, "HEMAT", input);
  expect(m.setPromoActive).toHaveBeenCalledWith(actor, "HEMAT", false);
});

it.each([[401, "Sesi berakhir. Masuk lagi."], [403, "Role Anda tidak bisa mengatur kode promo."]])("changes nothing on %i", async (status, error) => {
  m.requireStaff.mockResolvedValue(new Response(null, { status }));
  expect(await createPromoAction(input)).toEqual({ ok: false, error });
  expect(m.createPromo).not.toHaveBeenCalled();
});

it("shows input errors and hides unexpected ones", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.createPromo.mockRejectedValueOnce(new m.PromoInputError("Kode sudah ada."));
  expect(await createPromoAction(input)).toEqual({ ok: false, error: "Kode sudah ada." });
  m.createPromo.mockRejectedValueOnce(new Error("db"));
  expect(await createPromoAction(input)).toEqual({ ok: false, error: "Perubahan gagal disimpan. Coba lagi." });
});
