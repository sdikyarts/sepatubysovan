import "server-only";
import { db } from "@/lib/db";
import { formatDay, jakartaToday, minSubtotalMessage, normalizeCode, promoStatus, type PromoKind, type PromoRule } from "@/lib/promo";

// Checks a promo code for a customer. The admin side is in lib/admin-promos.ts.

/** The code can't be used; the message is shown to the customer. */
export class PromoError extends Error {}

type Row = {
  code: string; kind: PromoKind; value: number; max_discount: number | null; min_subtotal: number;
  starts_on: string; ends_on: string | null; usage_limit: number | null; once_per_customer: boolean; active: boolean;
};

/**
 * Returns the code's rule, or throws PromoError. `userId` is null for guests.
 * When placing an order, pass the transaction's client with `lock`: orders using the same
 * code then wait for each other, so a usage limit can't be passed.
 */
export async function checkPromo(
  input: { code: string; subtotal: number; userId: string | null },
  { client = db, lock = false }: { client?: Pick<typeof db, "query">; lock?: boolean } = {},
): Promise<PromoRule> {
  const code = normalizeCode(input.code);
  const { rows } = await client.query<Row>(
    `select code, kind, value, max_discount, min_subtotal, usage_limit, once_per_customer, active,
            to_char(starts_on, 'YYYY-MM-DD') as starts_on, to_char(ends_on, 'YYYY-MM-DD') as ends_on
     from promo_codes where code = $1${lock ? " for update" : ""}`,
    [code],
  );
  const promo = rows[0];
  if (!promo) throw new PromoError("Kode promo tidak ditemukan. Periksa lagi penulisannya.");

  const usage = await client.query<{ used: number; mine: number }>(
    `select count(*)::int as used, count(*) filter (where user_id = $2)::int as mine
     from orders where promo_code = $1 and status <> 'Dibatalkan'`,
    [code, input.userId],
  );
  const { used, mine } = usage.rows[0];

  const status = promoStatus({ active: promo.active, startsOn: promo.starts_on, endsOn: promo.ends_on, usageLimit: promo.usage_limit, used }, jakartaToday());
  if (status === "Nonaktif") throw new PromoError("Kode promo ini sedang tidak aktif.");
  if (status === "Berakhir") throw new PromoError("Kode promo ini sudah berakhir.");
  if (status === "Kuota habis") throw new PromoError("Kuota kode promo ini sudah habis.");
  if (status === "Terjadwal") throw new PromoError(`Kode promo ini berlaku mulai ${formatDay(promo.starts_on)}.`);
  if (promo.once_per_customer && mine > 0) throw new PromoError("Anda sudah memakai kode promo ini.");
  if (input.subtotal < promo.min_subtotal) throw new PromoError(minSubtotalMessage(promo.min_subtotal));

  return { code: promo.code, kind: promo.kind, value: promo.value, maxDiscount: promo.max_discount, minSubtotal: promo.min_subtotal };
}
