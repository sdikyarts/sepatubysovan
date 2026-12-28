import type { ShippingId } from "@/lib/order-flow";

/** Shipping choices as customers see them. Order prices use SHIPPING_COST in lib/orders.ts. */
export const shippingOptions: Record<ShippingId, { label: string; eta: string; cost: number; theme: string }> = {
  reguler: { label: "Reguler", eta: "2-4 Hari Kerja", cost: 0, theme: "#b8441a" },
  express: { label: "Express", eta: "1-2 Hari Kerja", cost: 25_000, theme: "#ab2975" },
  pickup: { label: "Pick-Up (Semarang)", eta: "Offline di Toko Semarang", cost: 0, theme: "#948181" },
};
