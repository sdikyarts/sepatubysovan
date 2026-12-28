import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeProduct } from "@/test/fixtures";
import type { Order } from "@/lib/orders";
import { CatalogProvider } from "../components/CatalogProvider";
import { Breadcrumb } from "./ui";
import { LatestAddress, OrderDetail, OrderHistory, OrdersSummary } from "./orders";

const product = makeProduct({ id: "p1", name: "Runner", brandSlug: "hoka", gender: "Women" });
const address = { street: "Jl. Mawar 1", province: "Jawa Tengah", city: "Semarang", district: "Tembalang", postalCode: "50275", note: "" };
function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "SBS-1", status: "Dikirim", shipping: "express", payment: "gopay",
    contact: { name: "Sovan", email: "s@x.id", phone: "0812", taxInvoice: false },
    address, shippingCost: 25_000, promoCode: null, discount: 0, total: 1_025_000, courier: "JNE", trackingNumber: "RESI123",
    createdAt: "2026-03-04T05:06:00.000Z",
    items: [{ productId: "p1", size: "41", quantity: 2, unitPrice: 500_000 }, { productId: "gone", size: "40", quantity: 1, unitPrice: 1 }],
    ...overrides,
  };
}
const orders = [
  makeOrder(),
  makeOrder({ id: "SBS-2", status: "Selesai", shipping: "pickup", address: null, shippingCost: 0, courier: null, trackingNumber: null }),
  makeOrder({ id: "SBS-3", status: "Dibatalkan" }),
  makeOrder({ id: "SBS-4" }),
];

function respond(body: unknown, ok = true) {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) })));
}
const wrap = (ui: React.ReactNode) => render(<CatalogProvider products={[product]}>{ui}</CatalogProvider>);

afterEach(() => vi.unstubAllGlobals());

describe("OrdersSummary", () => {
  it("renders nothing while loading, then the latest three orders", async () => {
    respond({ orders });
    const { container } = wrap(<OrdersSummary />);
    expect(container.innerHTML).toBe("");
    expect(await screen.findByRole("link", { name: "SBS-1" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "SBS-4" })).toBeNull();
    expect(screen.getAllByText("4 Maret 2026 · 1 produk")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Lihat Semua Pesanan" }).getAttribute("href")).toBe("/profil/riwayat-pesanan");
  });

  it("shows the empty state when the request fails", async () => {
    respond({}, false);
    wrap(<OrdersSummary />);
    expect(await screen.findByText("Belum ada pesanan.")).toBeTruthy();
  });
});

describe("LatestAddress", () => {
  it("shows the address of the first delivered order", async () => {
    respond({ orders: [orders[1], orders[0]] });
    wrap(<LatestAddress />);
    expect(await screen.findByText("Jl. Mawar 1")).toBeTruthy();
    expect(screen.getByText("Catatan untuk Kurir").nextElementSibling!.textContent).toBe("-");
  });

  it("explains when there is no address, also offline", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    wrap(<LatestAddress />);
    expect(await screen.findByText(/Belum ada alamat/)).toBeTruthy();
  });
});

describe("OrderHistory", () => {
  it("counts and lists every order with its items", async () => {
    respond({ orders });
    wrap(<OrderHistory />);
    expect(screen.getByText("Semua pesanan Anda di sepatubysovan (0 pesanan)")).toBeTruthy();
    const section = within((await screen.findByRole("heading", { name: "SBS-1" })).closest("section")!);
    expect(screen.getByText("Semua pesanan Anda di sepatubysovan (4 pesanan)")).toBeTruthy();
    expect(section.getByText("4 Maret 2026, 12:06 WIB")).toBeTruthy();
    expect(section.getByText("IDR 1.025.000,00")).toBeTruthy();
    expect(section.getByRole("heading", { name: "Runner" })).toBeTruthy();
    expect(section.getByText("Ukuran 41 - Jumlah 2")).toBeTruthy();
    expect(section.getByRole("link", { name: "Lihat Detail" }).getAttribute("href")).toBe("/profil/riwayat-pesanan/SBS-1");
  });

  it("shows no orders", async () => {
    respond({ orders: [] });
    wrap(<OrderHistory />);
    expect(await screen.findByText("Belum ada pesanan.")).toBeTruthy();
  });
});

describe("OrderDetail", () => {
  it("renders nothing while loading, then a full order", async () => {
    respond({ order: orders[0] });
    const { container } = wrap(<OrderDetail orderId="SBS 1" />);
    expect(container.innerHTML).toBe("");
    expect(await screen.findByRole("heading", { name: "Detail Pesanan" })).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith("/api/orders/SBS%201");
    expect(screen.getByText("Nomor pesanan SBS-1")).toBeTruthy();
    expect(screen.getByText("Lunas")).toBeTruthy();
    expect(screen.getByText("RESI123")).toBeTruthy();
    expect(screen.getByText("Jl. Mawar 1")).toBeTruthy();
    expect(screen.getByRole("img", { name: "GoPay" })).toBeTruthy();
    expect(screen.getByText("IDR 1.000.000,00")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Beli Lagi" }).getAttribute("href")).toBe("/produk/hoka/women/p1");
  });

  it("free pickup without address, cancelled tag, and no products to rebuy", async () => {
    respond({ order: makeOrder({ status: "Dibatalkan", shipping: "pickup", address: null, shippingCost: 0, courier: null, items: [] }) });
    wrap(<OrderDetail orderId="SBS-1" />);
    expect(await screen.findByText("Pick-Up (Semarang)")).toBeTruthy();
    expect(screen.getAllByText("Dibatalkan").length).toBeGreaterThan(1);
    expect(screen.getByText("Gratis")).toBeTruthy();
    expect(screen.getByText("GRATIS")).toBeTruthy();
    expect(screen.queryByText("Alamat Pengiriman")).toBeNull();
    expect(screen.queryByText("Kurir")).toBeNull();
    expect(screen.queryByRole("link", { name: "Beli Lagi" })).toBeNull();
  });

  it("shows not found for missing orders and fetch failures", async () => {
    respond({}, false);
    const { unmount } = wrap(<OrderDetail orderId="X" />);
    expect(await screen.findByRole("heading", { name: "Pesanan Tidak Ditemukan" })).toBeTruthy();
    expect(screen.getByText("Nomor pesanan X tidak ada di akun Anda.")).toBeTruthy();
    unmount();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    wrap(<OrderDetail orderId="Y" />);
    expect(await screen.findByRole("heading", { name: "Pesanan Tidak Ditemukan" })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("link", { name: "Kembali ke Riwayat Pesanan" })).toBeTruthy());
  });
});

describe("profile Breadcrumb", () => {
  it("links earlier crumbs and marks the current page", () => {
    render(<Breadcrumb trail={[{ label: "Profil", href: "/profil" }, { label: "Riwayat" }]} />);
    expect(screen.getByRole("link", { name: "Profil" }).getAttribute("href")).toBe("/profil");
    expect(screen.getByText("Riwayat").getAttribute("aria-current")).toBe("page");
  });
});
