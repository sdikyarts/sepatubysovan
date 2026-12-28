import { describe, expect, it } from "vitest";
import { formatDay, jakartaToday, promoDiscount, promoStatus } from "./promo";

describe("promoDiscount", () => {
  const percent = { kind: "percent" as const, value: 15, maxDiscount: null, minSubtotal: 0 };
  it("rounds a percentage down to whole rupiah", () => expect(promoDiscount(percent, 99_999)).toBe(14_999));
  it("respects the maximum", () => expect(promoDiscount({ ...percent, maxDiscount: 10_000 }, 1_000_000)).toBe(10_000));
  it("is 0 under the minimum and applies exactly at it", () => {
    expect(promoDiscount({ ...percent, minSubtotal: 100_000 }, 99_999)).toBe(0);
    expect(promoDiscount({ ...percent, minSubtotal: 100_000 }, 100_000)).toBe(15_000);
  });
  it("never exceeds the products' price", () => expect(promoDiscount({ ...percent, kind: "amount", value: 500_000 }, 300_000)).toBe(300_000));
});

describe("promoStatus", () => {
  const promo = { active: true, startsOn: "2027-01-05", endsOn: "2027-01-10", usageLimit: 2, used: 0 };
  it("includes the first and last day", () => {
    expect(promoStatus(promo, "2027-01-04")).toBe("Terjadwal");
    expect(promoStatus(promo, "2027-01-05")).toBe("Aktif");
    expect(promoStatus(promo, "2027-01-10")).toBe("Aktif");
    expect(promoStatus(promo, "2027-01-11")).toBe("Berakhir");
  });
  it("reports a used-up quota and a switched-off code", () => {
    expect(promoStatus({ ...promo, used: 2 }, "2027-01-06")).toBe("Kuota habis");
    expect(promoStatus({ ...promo, active: false }, "2027-01-06")).toBe("Nonaktif");
  });
});

it("uses Jakarta's date, and formats days without shifting them", () => {
  expect(jakartaToday(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
  expect(formatDay("2027-01-05")).toBe("5 Jan 2027");
});
