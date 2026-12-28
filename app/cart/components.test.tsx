import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeProduct } from "@/test/fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/cart",
  useSearchParams: () => new URLSearchParams(),
}));

import {
  addressRows, CartShell, contactRows, DetailList, EmptyCart, OrderSummary, PaymentLogo,
  ShippingCard, StepHeader, subtotalOf, toLines,
} from "./components";
import { syncAccount } from "@/lib/store";
import { updateCheckout } from "./checkout-store";

const a = makeProduct({ id: "a", name: "Alpha", price: 100_000, oldPrice: 200_000 });
const b = makeProduct({ id: "b", name: "Beta", price: 50_000 });
const lines = toLines(
  [{ productId: "a", size: "41", quantity: 2 }, { productId: "b", size: "42", quantity: 1 }, { productId: "gone", size: "40", quantity: 1 }],
  (id) => [a, b].find((p) => p.id === id),
);

describe("cart helpers", () => {
  it("drops unknown products and totals the rest", () => {
    expect(lines.map((l) => l.product.id)).toEqual(["a", "b"]);
    expect(subtotalOf(lines)).toBe(250_000);
  });

  it("builds contact and address rows", () => {
    expect(contactRows({ name: "N", email: "e", phone: "p", taxInvoice: false })[2]).toEqual(["Nomor Telepon/WhatsApp", "p"]);
    expect(addressRows({ street: "S", province: "P", city: "C", district: "D", postalCode: "5", note: "" })).toHaveLength(6);
  });
});

describe("CartShell", () => {
  it("renders the breadcrumb and children", () => {
    render(<CartShell crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]}><p>isi</p></CartShell>);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/");
    expect(within(nav).getByText("Cart").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("isi")).toBeTruthy();
  });
});

describe("OrderSummary", () => {
  const respond = (body: unknown, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));
  const apply = (code: string) => {
    fireEvent.change(screen.getByRole("textbox", { name: "Kode Promo" }), { target: { value: code } });
    fireEvent.click(screen.getByRole("button", { name: "Pakai Kode" }));
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    act(() => updateCheckout({ promo: undefined }));
  });

  it("applies a promo code to the total and removes it again", async () => {
    respond({ promo: { code: "HEMAT10", kind: "percent", value: 10, maxDiscount: null, minSubtotal: 200_000 } });
    const { rerender } = render(<OrderSummary lines={lines} shipping="express" />);
    apply("hemat10");
    expect(await screen.findByText("-IDR 25.000,00")).toBeTruthy();
    expect(screen.getByText("IDR 250.000,00", { selector: "strong:has(+ small)" })).toBeTruthy();
    // Removing an item drops the cart under the minimum: no discount, and the reason is shown.
    rerender(<OrderSummary lines={lines.slice(1)} shipping="express" />);
    expect(screen.queryByText("-IDR 25.000,00")).toBeNull();
    expect(screen.getByText("Belanja minimal IDR 200.000,00 untuk memakai kode ini.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hapus kode HEMAT10" }));
    expect(screen.getByRole("textbox", { name: "Kode Promo" })).toBeTruthy();
  });

  it("shows the server's reason, or a retry message when offline", async () => {
    respond({ error: "Kode promo ini sudah berakhir." }, false);
    render(<OrderSummary lines={lines} shipping="reguler" />);
    apply("LAMA");
    expect((await screen.findByRole("alert")).textContent).toBe("Kode promo ini sudah berakhir.");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    apply("LAMA2");
    expect((await screen.findByRole("alert")).textContent).toBe("Kode promo gagal dicek. Coba lagi.");
  });

  it("shows the discount of a placed order", () => {
    render(<OrderSummary lines={lines} shipping="reguler" showPromo={false} placedPromo={{ code: "HEMAT10", discount: 50_000 }} />);
    expect(screen.getByText("Promo HEMAT10")).toBeTruthy();
    expect(screen.getByText("IDR 200.000,00", { selector: "strong:has(+ small)" })).toBeTruthy();
  });

  it("lists items, totals with pending shipping, and asks for a promo code when empty", () => {
    render(<OrderSummary lines={lines} shipping="pending" action={<button type="button">Bayar</button>} />);
    const summary = screen.getByRole("complementary", { name: "Ringkasan Pemesanan" });
    expect(within(summary).getByRole("heading", { name: "Alpha" })).toBeTruthy();
    expect(within(summary).getByText("Ukuran 41 - Jumlah 2")).toBeTruthy();
    expect(within(summary).getByText("Dihitung saat checkout")).toBeTruthy();
    expect(within(summary).getAllByText("IDR 250.000,00")).toHaveLength(2);
    const apply = screen.getByRole("button", { name: "Pakai Kode" });
    fireEvent.click(apply);
    expect(screen.getByText("Masukkan kode promo.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Kode Promo" }), { target: { value: "HEMAT" } });
    expect(screen.queryByText("Masukkan kode promo.")).toBeNull();
    expect(screen.getByRole("button", { name: "Bayar" })).toBeTruthy();
  });

  it("adds paid shipping or shows Gratis, and can hide items and promo", () => {
    const { rerender } = render(<OrderSummary lines={lines} shipping="express" showItems={false} showPromo={false} totalLabel="Total Bayar" />);
    expect(screen.queryByRole("heading", { name: "Alpha" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Kode Promo" })).toBeNull();
    expect(screen.getByText("IDR 25.000,00")).toBeTruthy();
    expect(screen.getByText("IDR 275.000,00")).toBeTruthy();
    expect(screen.getByText("Total Bayar")).toBeTruthy();
    rerender(<OrderSummary lines={lines} shipping="reguler" />);
    expect(screen.getByText("Gratis")).toBeTruthy();
  });
});

describe("small pieces", () => {
  it("StepHeader links Edit only when not active", () => {
    const { rerender } = render(<StepHeader title="Kontak" editHref="/cart/kontak" />);
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/cart/kontak");
    rerender(<StepHeader title="Kontak" editHref="/cart/kontak" active />);
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
    expect(screen.getByText("Edit")).toBeTruthy();
  });

  it("DetailList shows a dash for empty values", () => {
    render(<DetailList rows={[["Nama", "Sovan"], ["Catatan", ""]]} />);
    expect(screen.getByText("Sovan")).toBeTruthy();
    expect(screen.getByText("-")).toBeTruthy();
  });

  it("ShippingCard is a radio when selectable, plain otherwise", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<ShippingCard id="express" selected onSelect={onSelect} />);
    const radio = screen.getByRole("radio", { name: /Express/ });
    expect(radio.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(radio);
    expect(onSelect).toHaveBeenCalled();
    rerender(<ShippingCard id="pickup" wide />);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Pick-Up (Semarang)")).toBeTruthy();
    expect(screen.getByText("Gratis")).toBeTruthy();
  });

  it("PaymentLogo shows the method's logo, with or without crop", () => {
    render(<><PaymentLogo id="gopay" /><PaymentLogo id="ovo" /></>);
    expect(screen.getByRole("img", { name: "GoPay" }).getAttribute("src")).toContain("gopay.png");
    expect(screen.getByRole("img", { name: "OVO" })).toBeTruthy();
  });

  it("EmptyCart waits for the saved cart, then links to the shop", async () => {
    render(<EmptyCart />);
    expect(screen.getByText("Memuat cart...")).toBeTruthy();
    await act(() => syncAccount(false));
    expect(screen.getByText("Cart Anda masih kosong.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Mulai Belanja" }).getAttribute("href")).toBe("/produk");
  });
});
