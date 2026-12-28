"use client";

import { useSyncExternalStore } from "react";
import type { PromoRule } from "@/lib/promo";
import type { CartItem } from "@/lib/store";

export type Contact = { name: string; email: string; phone: string; taxInvoice: boolean };
export type Address = { street: string; province: string; city: string; district: string; postalCode: string; note: string };
export type ShippingId = "reguler" | "express" | "pickup";
export type PaymentId =
  | "gopay" | "shopeepay" | "ovo" | "dana" | "qris"
  | "bca" | "mandiri" | "bni" | "bri"
  | "mastercard" | "visa";

export type PlacedOrder = {
  id: string;
  paidAt: string;
  items: CartItem[];
  total: number;
  shippingCost: number;
  promo?: { code: string; discount: number };
};

export type Checkout = {
  contact?: Contact;
  shipping?: ShippingId;
  address?: Address;
  payment?: PaymentId;
  promo?: PromoRule; // applied code; the discount is worked out from the current cart
  order?: PlacedOrder;
};

export const shippingOptions: Record<ShippingId, { label: string; eta: string; cost: number; theme: string }> = {
  reguler: { label: "Reguler", eta: "2-4 Hari Kerja", cost: 0, theme: "#b8441a" },
  express: { label: "Express", eta: "1-2 Hari Kerja", cost: 25_000, theme: "#ab2975" },
  pickup: { label: "Pick-Up (Semarang)", eta: "Offline di Toko Semarang", cost: 0, theme: "#948181" },
};

/** Logo sizes and tile colours come from the Figma payment section (43:1873). */
export const paymentGroups: { title: string; methods: { id: PaymentId; label: string; background: string; width: number; height: number; crop?: string }[] }[] = [
  {
    title: "Dompet Digital dan QRIS",
    methods: [
      { id: "gopay", label: "GoPay", background: "#00a9cf", width: 90.835, height: 25.846, crop: "gopay" },
      { id: "shopeepay", label: "ShopeePay", background: "#e74b2c", width: 90.835, height: 17.386 },
      { id: "ovo", label: "OVO", background: "#4c318f", width: 55.525, height: 17.826 },
      { id: "dana", label: "DANA", background: "#108ae4", width: 76.319, height: 22.376 },
      { id: "qris", label: "QRIS", background: "#000000", width: 68.166, height: 25.846 },
    ],
  },
  {
    title: "Bank Transfer",
    methods: [
      { id: "bca", label: "BCA", background: "#005caa", width: 79.068, height: 25.846 },
      { id: "mandiri", label: "Mandiri", background: "#0d2a58", width: 79.759, height: 23.314 },
      { id: "bni", label: "BNI", background: "#f4550c", width: 77.804, height: 22.703, crop: "bni" },
      { id: "bri", label: "BRI", background: "#0854bd", width: 59.147, height: 22.328 },
    ],
  },
  {
    title: "Kartu Debit dan Kartu Kredit",
    methods: [
      { id: "mastercard", label: "Mastercard", background: "#000000", width: 61.971, height: 34.859 },
      { id: "visa", label: "Visa", background: "#171d6b", width: 64.18, height: 20.794 },
    ],
  },
];

export const paymentMethods = paymentGroups.flatMap((group) => group.methods);

const KEY = "sbs-checkout";
const listeners = new Set<() => void>();
const empty: Checkout = {};
let cache: Checkout | undefined;

function read(): Checkout {
  if (cache) return cache;
  try {
    cache = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}") as Checkout;
  } catch {
    cache = {};
  }
  return cache;
}

export function updateCheckout(patch: Partial<Checkout>) {
  cache = { ...read(), ...patch };
  window.sessionStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCheckout() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

/** True once the browser stores have been read, so pages don't flash "cart empty" during hydration. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
