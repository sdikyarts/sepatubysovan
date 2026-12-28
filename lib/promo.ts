import { formatIdr } from "@/lib/products";

// Promo code rules shared by the checkout, the admin area and the server.

export type PromoKind = "percent" | "amount";

/** What a code takes off, without who may use it or when. */
export type PromoRule = {
  code: string;
  kind: PromoKind;
  value: number;
  maxDiscount: number | null;
  minSubtotal: number;
};

export const normalizeCode = (code: string) => code.trim().toUpperCase();

/** Discount in IDR on the products. 0 when the cart is under the code's minimum. */
export function promoDiscount(rule: Omit<PromoRule, "code">, subtotal: number) {
  if (subtotal < rule.minSubtotal) return 0;
  const raw = rule.kind === "percent" ? Math.floor((subtotal * rule.value) / 100) : rule.value;
  return Math.min(raw, rule.maxDiscount ?? raw, subtotal);
}

export const minSubtotalMessage = (minSubtotal: number) => `Belanja minimal IDR ${formatIdr(minSubtotal)} untuk memakai kode ini.`;

export type PromoStatus = "Aktif" | "Terjadwal" | "Berakhir" | "Kuota habis" | "Nonaktif";

type Availability = { active: boolean; startsOn: string; endsOn: string | null; usageLimit: number | null; used: number };

/** `today` and the dates are YYYY-MM-DD in Jakarta time, so they compare as text. */
export function promoStatus(promo: Availability, today: string): PromoStatus {
  if (!promo.active) return "Nonaktif";
  if (promo.endsOn && today > promo.endsOn) return "Berakhir";
  if (promo.usageLimit !== null && promo.used >= promo.usageLimit) return "Kuota habis";
  if (today < promo.startsOn) return "Terjadwal";
  return "Aktif";
}

export function jakartaToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "2027-01-05" → "5 Jan 2027" */
export function formatDay(day: string) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${day}T00:00:00Z`));
}
