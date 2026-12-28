import { beforeEach, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));

import { checkPromo, PromoError } from "./promos";

const row = {
  code: "HEMAT", kind: "amount", value: 50_000, max_discount: null, min_subtotal: 100_000, starts_on: "2020-01-01", ends_on: null as string | null,
  usage_limit: null as number | null, once_per_customer: true, active: true,
};
const seed = (patch: Partial<typeof row> | null = {}, usage = { used: 0, mine: 0 }) =>
  fake.current!.answer((sql) => (sql.includes("from promo_codes") ? { rows: patch ? [{ ...row, ...patch }] : [] } : { rows: [usage] }));
const check = (subtotal = 100_000, userId: string | null = "u1") => checkPromo({ code: " hemat ", subtotal, userId });

beforeEach(() => {
  fake.current = createFakeDb();
});

it("returns the rule for a usable code, whatever its casing", async () => {
  seed();
  expect(await check()).toEqual({ code: "HEMAT", kind: "amount", value: 50_000, maxDiscount: null, minSubtotal: 100_000 });
  expect(fake.current!.calls[0].params).toEqual(["HEMAT"]);
  expect(fake.current!.calls[0].sql).not.toContain("for update");
});

it.each([
  ["unknown", null, undefined, /tidak ditemukan/],
  ["off", { active: false }, undefined, /tidak aktif/],
  ["ended", { ends_on: "2020-02-01" }, undefined, /sudah berakhir/],
  ["scheduled", { starts_on: "2999-01-05" }, undefined, /mulai 5 Jan 2999/],
  ["used up", { usage_limit: 3 }, { used: 3, mine: 0 }, /Kuota/],
  ["already used by this account", {}, { used: 1, mine: 1 }, /sudah memakai/],
])("rejects a code that is %s", async (_name, patch, usage, message) => {
  seed(patch, usage);
  await expect(check()).rejects.toThrow(message);
  await expect(check()).rejects.toBeInstanceOf(PromoError);
});

it("rejects a cart under the minimum", async () => {
  seed();
  await expect(check(99_999)).rejects.toThrow("Belanja minimal IDR 100.000,00");
});

it("lets an account reuse a code without the once-per-account rule", async () => {
  seed({ once_per_customer: false }, { used: 1, mine: 1 });
  expect((await check()).code).toBe("HEMAT");
});
