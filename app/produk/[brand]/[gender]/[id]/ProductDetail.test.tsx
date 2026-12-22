import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeProduct } from "@/test/fixtures";
import { stubResizeObserver } from "@/test/ui-mocks";
import { useCart } from "@/lib/store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/produk",
  useSearchParams: () => new URLSearchParams(),
}));

import ProductDetail from "./ProductDetail";

function CartDump() {
  const cart = useCart();
  return <pre data-testid="cart">{JSON.stringify(cart.items)}</pre>;
}

beforeEach(() => stubResizeObserver());

const product = makeProduct({
  id: "p1", name: "Runner", sizes: ["40", "41", "42"], soldOut: ["40"],
  images: ["/a.png", "/b.png"], details: [["Bahan", "Mesh _breathable_ upper"]],
});

describe("ProductDetail", () => {
  it("shows the product, preselects the first in-stock size and switches images", () => {
    render(<ProductDetail product={product} related={[]} more={[]} />);
    expect(screen.getByRole("heading", { level: 1, name: "Runner" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "40" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "41" }).getAttribute("aria-pressed")).toBe("true");
    const main = screen.getByRole("img", { name: "Runner" });
    expect(main.getAttribute("src")).toContain("a.png");
    fireEvent.click(screen.getByRole("button", { name: "Gambar 2" }));
    expect(screen.getByRole("img", { name: "Runner" }).getAttribute("src")).toContain("b.png");
    expect(screen.queryByRole("heading", { name: "Produk Terkait" })).toBeNull();
  });

  it("quantity cannot go below 1; add to cart stores size and quantity", () => {
    render(<><ProductDetail product={product} related={[]} more={[]} /><CartDump /></>);
    const minus = screen.getByRole("button", { name: "Kurangi jumlah" }) as HTMLButtonElement;
    expect(minus.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Tambah jumlah" }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah jumlah" }));
    expect(minus.disabled).toBe(false);
    fireEvent.click(minus);
    expect(screen.getByText("2", { selector: "output" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "42" }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah ke Cart" }));
    expect(JSON.parse(screen.getByTestId("cart").textContent!)).toContainEqual({ productId: "p1", size: "42", quantity: 2 });
    expect(screen.getByRole("link", { name: "Lihat cart" }).getAttribute("href")).toBe("/cart");
    fireEvent.click(screen.getByRole("button", { name: "41" }));
    expect(screen.queryByRole("link", { name: "Lihat cart" })).toBeNull();
  });

  it("disables add to cart when every size is sold out", () => {
    render(<ProductDetail product={makeProduct({ sizes: ["40"], soldOut: ["40"] })} related={[]} more={[]} />);
    expect((screen.getByRole("button", { name: "Tambah ke Cart" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Gambar 1" })).toBeNull();
  });

  it("toggles wishlist and accordions, renders italics and product rows", () => {
    render(<ProductDetail product={product} related={[makeProduct({ id: "r", name: "Rel" })]} more={[makeProduct({ id: "m", name: "More" })]} />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah ke wishlist" }));
    expect(screen.getByRole("button", { name: "Hapus dari wishlist" }).getAttribute("aria-pressed")).toBe("true");
    const detail = screen.getByRole("button", { name: "Detail Barang" });
    expect(detail.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(detail);
    expect(detail.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("breathable").tagName).toBe("EM");
    expect(screen.getByRole("heading", { name: "Produk Terkait" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Rel" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Lihat Lebih Banyak" }).getAttribute("href")).toBe("/produk");
  });
});
