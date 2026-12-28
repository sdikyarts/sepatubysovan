import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getSession: vi.fn(), checkPromo: vi.fn(), PromoError: class extends Error {} }));
vi.mock("@/lib/auth/server", () => ({ auth: { getSession: m.getSession } }));
vi.mock("@/lib/promos", () => ({ checkPromo: m.checkPromo, PromoError: m.PromoError }));

import { POST } from "./route";

const post = (body: string) => POST(new Request("http://localhost/api/promo", { method: "POST", body }));

beforeEach(() => {
  vi.resetAllMocks();
  m.getSession.mockResolvedValue({ data: null });
});

it("checks the code for a guest or the signed-in account", async () => {
  m.checkPromo.mockResolvedValue({ code: "HEMAT" });
  const res = await post(JSON.stringify({ code: "HEMAT", subtotal: 5 }));
  expect(await res.json()).toEqual({ promo: { code: "HEMAT" } });
  expect(m.checkPromo).toHaveBeenLastCalledWith({ code: "HEMAT", subtotal: 5, userId: null });
  m.getSession.mockResolvedValue({ data: { user: { id: "u1" } } });
  await post(JSON.stringify({ code: "HEMAT", subtotal: 5 }));
  expect(m.checkPromo).toHaveBeenLastCalledWith({ code: "HEMAT", subtotal: 5, userId: "u1" });
});

it("answers 400 for bad input and unusable codes, and passes other errors on", async () => {
  expect((await post("bukan json")).status).toBe(400);
  expect((await post(JSON.stringify({ code: 1, subtotal: 5 }))).status).toBe(400);
  m.checkPromo.mockRejectedValueOnce(new m.PromoError("Sudah berakhir."));
  const res = await post(JSON.stringify({ code: "LAMA", subtotal: 5 }));
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "Sudah berakhir." });
  m.checkPromo.mockRejectedValueOnce(new Error("db"));
  await expect(post(JSON.stringify({ code: "X", subtotal: 5 }))).rejects.toThrow("db");
});
