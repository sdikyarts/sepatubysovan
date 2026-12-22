// Order status flow, shared by the server checks, the admin screens and the customer pages.
//   courier (reguler, express): Dibayar → Dikemas → Dikirim → Selesai
//   pickup:                     Dibayar → Dikemas → Siap Diambil → Selesai
//   Dibatalkan only before Dikirim / Siap Diambil.

export const ORDER_STATUSES = ["Dibayar", "Dikemas", "Dikirim", "Siap Diambil", "Selesai", "Dibatalkan"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type ShippingId = "reguler" | "express" | "pickup";

const COURIER_FLOW: OrderStatus[] = ["Dibayar", "Dikemas", "Dikirim", "Selesai"];
const PICKUP_FLOW: OrderStatus[] = ["Dibayar", "Dikemas", "Siap Diambil", "Selesai"];

export function flowFor(shipping: ShippingId) {
  return shipping === "pickup" ? PICKUP_FLOW : COURIER_FLOW;
}

/** The single forward step from `status`, or null when the order is finished or cancelled. */
export function nextStatus(shipping: ShippingId, status: OrderStatus): OrderStatus | null {
  const flow = flowFor(shipping);
  const index = flow.indexOf(status);
  return index >= 0 && index < flow.length - 1 ? flow[index + 1] : null;
}

/** Cancelling is only allowed before the order leaves the store or is ready for pickup. */
export function canCancel(status: OrderStatus) {
  return status === "Dibayar" || status === "Dikemas";
}

/** Moving to Dikirim needs a courier name and tracking number. */
export function needsTracking(status: OrderStatus) {
  return status === "Dikirim";
}

/** What the customer reads on their order page, per status and shipping option. */
export function statusNote(status: OrderStatus, shipping: ShippingId): string {
  switch (status) {
    case "Dibayar":
      return "Pembayaran diterima. Pesanan Anda akan segera dikemas.";
    case "Dikemas":
      return shipping === "pickup"
        ? "Pesanan Anda sedang disiapkan. Kami kabari saat siap diambil di Toko Semarang."
        : "Pesanan Anda sedang dikemas dan akan segera dikirim.";
    case "Dikirim":
      return "Pesanan Anda sudah dikirim. Lacak paket dengan nomor resi di bawah.";
    case "Siap Diambil":
      return "Pesanan siap diambil di Toko Semarang. Tunjukkan nomor pesanan saat mengambil.";
    case "Selesai":
      return shipping === "pickup" ? "Pesanan sudah diambil. Terima kasih telah berbelanja!" : "Pesanan Anda sudah diterima. Terima kasih telah berbelanja!";
    case "Dibatalkan":
      return "Pesanan ini dibatalkan.";
  }
}

/** Statuses that still need someone in the shop to act ("needs action" accent in admin). */
export const NEEDS_ACTION: OrderStatus[] = ["Dibayar", "Dikemas"];
