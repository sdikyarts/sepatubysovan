import type { AdminPromo } from "@/lib/admin-promos";
import { formatIdr } from "@/lib/products";
import { formatDay, type PromoStatus } from "@/lib/promo";

export const promoTone = (status: PromoStatus) => (status === "Aktif" ? "moving" : status === "Terjadwal" ? "done" : "cancelled");

export const discountText = (p: Pick<AdminPromo, "kind" | "value">) => (p.kind === "percent" ? `${p.value}%` : `IDR ${formatIdr(p.value)}`);

export const periodText = (p: Pick<AdminPromo, "startsOn" | "endsOn">) =>
  p.endsOn ? `${formatDay(p.startsOn)} sampai ${formatDay(p.endsOn)}` : `Mulai ${formatDay(p.startsOn)}`;

export const usageText = (p: Pick<AdminPromo, "used" | "usageLimit">) => (p.usageLimit === null ? `${p.used} pesanan` : `${p.used} dari ${p.usageLimit} pesanan`);
