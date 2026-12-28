import "server-only";
import { db } from "@/lib/db";
import { normalizeCode, type PromoKind, type PromoRule } from "@/lib/promo";

// Staff side of promo codes: list (promos.view), create and edit (promos.manage).
// A code is never deleted or renamed, because past orders point to it. Turn it off instead.

export class PromoInputError extends Error {}

export type AdminPromo = PromoRule & {
  startsOn: string; // YYYY-MM-DD, Jakarta
  endsOn: string | null;
  usageLimit: number | null;
  oncePerCustomer: boolean;
  active: boolean;
  used: number; // orders, not counting cancelled ones
  discountGiven: number; // IDR over those orders
  createdBy: string;
  createdAt: string; // ISO
  updatedBy: string;
  updatedAt: string; // ISO
};

/** Form values. Optional numbers and dates are "" when left empty. */
export type PromoInput = {
  code?: string; // only read when creating
  kind: string;
  value: string;
  maxDiscount: string;
  minSubtotal: string;
  startsOn: string;
  endsOn: string;
  usageLimit: string;
  oncePerCustomer: boolean;
};

type Actor = { id: string; name: string };

const SELECT = `
  select p.*, to_char(p.starts_on, 'YYYY-MM-DD') as starts_day, to_char(p.ends_on, 'YYYY-MM-DD') as ends_day,
         count(o.id)::int as used, coalesce(sum(o.discount), 0)::bigint as discount_given
  from promo_codes p left join orders o on o.promo_code = p.code and o.status <> 'Dibatalkan'`;

type Row = {
  code: string; kind: PromoKind; value: number; max_discount: number | null; min_subtotal: number;
  starts_day: string; ends_day: string | null; usage_limit: number | null; once_per_customer: boolean; active: boolean;
  used: number; discount_given: string; created_by_name: string; created_at: Date; updated_by_name: string; updated_at: Date;
};

const toPromo = (r: Row): AdminPromo => ({
  code: r.code, kind: r.kind, value: r.value, maxDiscount: r.max_discount, minSubtotal: r.min_subtotal,
  startsOn: r.starts_day, endsOn: r.ends_day, usageLimit: r.usage_limit, oncePerCustomer: r.once_per_customer, active: r.active,
  used: r.used, discountGiven: Number(r.discount_given),
  createdBy: r.created_by_name, createdAt: r.created_at.toISOString(), updatedBy: r.updated_by_name, updatedAt: r.updated_at.toISOString(),
});

export async function listPromos() {
  const { rows } = await db.query<Row>(`${SELECT} group by p.code order by p.created_at desc`);
  return rows.map(toPromo);
}

export async function getPromo(code: string) {
  const { rows } = await db.query<Row>(`${SELECT} where p.code = $1 group by p.code`, [normalizeCode(code)]);
  return rows[0] ? toPromo(rows[0]) : null;
}

const MAX_IDR = 1_000_000_000;

function wholeNumber(value: unknown, label: string, max: number) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new PromoInputError(`${label} harus angka bulat dari 1 sampai ${max.toLocaleString("id-ID")}.`);
  return n;
}

/** Form values come from the browser, so anything that isn't text counts as empty. */
const textOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const optional = (value: unknown) => textOf(value) || null;

function day(value: unknown, label: string) {
  const text = textOf(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00Z`) : null;
  // The round trip rejects days that don't exist, such as 2027-02-30.
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) throw new PromoInputError(`${label} tidak valid.`);
  return text;
}

function clean(input: PromoInput) {
  if (input.kind !== "percent" && input.kind !== "amount") throw new PromoInputError("Pilih jenis potongan.");
  const percent = input.kind === "percent";
  const maxDiscount = percent ? optional(input.maxDiscount) : null;
  const minSubtotal = optional(input.minSubtotal);
  const usageLimit = optional(input.usageLimit);
  const startsOn = day(input.startsOn, "Tanggal mulai");
  const endsOn = optional(input.endsOn) && day(input.endsOn, "Tanggal berakhir");
  if (endsOn && endsOn < startsOn) throw new PromoInputError("Tanggal berakhir tidak boleh sebelum tanggal mulai.");
  return [
    input.kind,
    wholeNumber(input.value, "Besar potongan", percent ? 100 : MAX_IDR),
    maxDiscount && wholeNumber(maxDiscount, "Potongan maksimal", MAX_IDR),
    // 0 means the same as leaving the minimum empty.
    minSubtotal && Number(minSubtotal) !== 0 ? wholeNumber(minSubtotal, "Belanja minimal", MAX_IDR) : 0,
    startsOn,
    endsOn,
    usageLimit && wholeNumber(usageLimit, "Kuota pemakaian", 1_000_000),
    Boolean(input.oncePerCustomer),
  ];
}

export async function createPromo(actor: Actor, input: PromoInput) {
  const code = normalizeCode(String(input.code ?? ""));
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new PromoInputError("Kode harus 3 sampai 20 huruf atau angka, tanpa spasi.");
  const { rowCount } = await db.query(
    `insert into promo_codes (code, kind, value, max_discount, min_subtotal, starts_on, ends_on, usage_limit, once_per_customer,
                              created_by, created_by_name, updated_by_name)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11) on conflict (code) do nothing`,
    [code, ...clean(input), actor.id, actor.name],
  );
  if (!rowCount) throw new PromoInputError(`Kode ${code} sudah ada. Pakai kode lain.`);
  return code;
}

export async function updatePromo(actor: Actor, code: string, input: PromoInput) {
  const { rowCount } = await db.query(
    `update promo_codes set kind = $2, value = $3, max_discount = $4, min_subtotal = $5, starts_on = $6, ends_on = $7,
            usage_limit = $8, once_per_customer = $9, updated_by_name = $10, updated_at = now()
     where code = $1`,
    [code, ...clean(input), actor.name],
  );
  if (!rowCount) throw new PromoInputError("Kode promo tidak ditemukan.");
}

export async function setPromoActive(actor: Actor, code: string, active: boolean) {
  const { rowCount } = await db.query(
    "update promo_codes set active = $2, updated_by_name = $3, updated_at = now() where code = $1",
    [code, active, actor.name],
  );
  if (!rowCount) throw new PromoInputError("Kode promo tidak ditemukan.");
}
