import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
}));

import { createPromo, getPromo, listPromos, PromoInputError, setPromoActive, updatePromo, type PromoInput } from "./admin-promos";

const actor = { id: "u1", name: "Rina" };
const input: PromoInput = {
  code: "hemat10", kind: "percent", value: "10", maxDiscount: "50000", minSubtotal: "", startsOn: "2027-01-01", endsOn: "", usageLimit: "", oncePerCustomer: true,
};

beforeEach(() => {
  fake.current = createFakeDb();
  fake.current.answer(() => ({ rows: [], rowCount: 1 }));
});

describe("createPromo", () => {
  it("stores the cleaned values and who made it", async () => {
    expect(await createPromo(actor, input)).toBe("HEMAT10");
    expect(fake.current!.calls[0].params).toEqual(["HEMAT10", "percent", 10, 50_000, 0, "2027-01-01", null, null, true, "u1", "Rina"]);
  });
  it("ignores a maximum on nominal codes", async () => {
    await createPromo(actor, { ...input, kind: "amount", value: "25000", minSubtotal: "0", endsOn: "2027-01-31", usageLimit: "100" });
    expect(fake.current!.calls[0].params.slice(1, 9)).toEqual(["amount", 25_000, null, 0, "2027-01-01", "2027-01-31", 100, true]);
  });
  it("reports a code that already exists", async () => {
    fake.current!.answer(() => ({ rows: [], rowCount: 0 }));
    await expect(createPromo(actor, input)).rejects.toThrow("Kode HEMAT10 sudah ada");
  });
  it.each([
    [{ code: "AB" }, /3 sampai 20/],
    [{ code: "HEMAT 10" }, /tanpa spasi/],
    [{ kind: "gratis" }, /jenis potongan/],
    [{ value: "101" }, /Besar potongan/],
    [{ value: "" }, /Besar potongan/],
    [{ maxDiscount: "1.5" }, /Potongan maksimal/],
    [{ usageLimit: "0" }, /Kuota/],
    [{ startsOn: "2027-02-30" }, /Tanggal mulai/],
    [{ endsOn: "besok" }, /Tanggal berakhir/],
    [{ endsOn: "2026-12-31" }, /sebelum tanggal mulai/],
  ])("rejects %o", async (patch, message) => {
    await expect(createPromo(actor, { ...input, ...patch })).rejects.toThrow(message);
    await expect(createPromo(actor, { ...input, ...patch })).rejects.toBeInstanceOf(PromoInputError);
    expect(fake.current!.calls).toHaveLength(0);
  });
});

it("updates and switches codes, and reports unknown ones", async () => {
  await updatePromo(actor, "HEMAT10", input);
  await setPromoActive(actor, "HEMAT10", false);
  expect(fake.current!.calls[0].params.at(-1)).toBe("Rina");
  expect(fake.current!.calls[1].params).toEqual(["HEMAT10", false, "Rina"]);
  fake.current!.answer(() => ({ rows: [], rowCount: 0 }));
  await expect(updatePromo(actor, "X", input)).rejects.toThrow("tidak ditemukan");
  await expect(setPromoActive(actor, "X", true)).rejects.toThrow("tidak ditemukan");
});

it("maps rows for the list and a single code", async () => {
  const at = new Date("2026-12-28T00:00:00Z");
  fake.current!.answer(() => ({
    rows: [{
      code: "HEMAT10", kind: "percent", value: 10, max_discount: null, min_subtotal: 0, starts_day: "2027-01-01", ends_day: null, usage_limit: null,
      once_per_customer: true, active: true, used: 2, discount_given: "300000", created_by_name: "Rina", created_at: at, updated_by_name: "Rina", updated_at: at,
    }],
  }));
  expect((await listPromos())[0]).toMatchObject({ code: "HEMAT10", used: 2, discountGiven: 300_000, startsOn: "2027-01-01", createdBy: "Rina" });
  expect((await getPromo("hemat10"))!.code).toBe("HEMAT10");
  expect(fake.current!.calls[1].params).toEqual(["HEMAT10"]);
  fake.current!.answer(() => undefined);
  expect(await getPromo("X")).toBeNull();
});
