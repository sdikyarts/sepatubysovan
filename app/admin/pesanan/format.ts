import { NEEDS_ACTION, type OrderStatus, type ShippingId } from "@/lib/order-flow";

export const SHIPPING_LABEL: Record<ShippingId, string> = { reguler: "Reguler", express: "Express", pickup: "Pick-Up (Semarang)" };

/** Colour tone for a status: "action" = the shop still has to do something. */
export function statusTone(status: OrderStatus) {
  if (NEEDS_ACTION.includes(status)) return "action";
  if (status === "Selesai") return "done";
  if (status === "Dibatalkan") return "cancelled";
  return "moving";
}

const jakarta = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...options }).format(new Date(iso));

export const formatDate = (iso: string) => jakarta(iso, { day: "numeric", month: "short", year: "numeric" });
export const formatTime = (iso: string) => `${jakarta(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":")} WIB`;
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;
