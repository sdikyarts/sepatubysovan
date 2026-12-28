import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeProduct } from "@/test/fixtures";
import { stubMatchMedia } from "@/test/ui-mocks";
import { CatalogProvider } from "../components/CatalogProvider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/produk",
  useSearchParams: () => new URLSearchParams(),
}));

import ProductListing from "./ProductListing";

const products = [
  makeProduct({ id: "a", name: "Alpha", brand: "Puma", gender: "Men", price: 500_000, sizes: ["40"] }),
  makeProduct({ id: "b", name: "Beta", brand: "Hoka", gender: "Women", price: 2_000_000, sizes: ["38"] }),
  makeProduct({ id: "c", name: "Gamma", brand: "Hoka", gender: "Unisex", price: 3_000_000, sizes: ["44"] }),
  makeProduct({ id: "k", name: "Delta", brand: "Converse", gender: "Kids", price: 400_000, sizes: ["28"] }),
  makeProduct({ id: "h", name: "Hidden", brand: "Zeta", visible: false }),
];

function setup(props: Partial<Parameters<typeof ProductListing>[0]> = {}) {
  return render(
    <CatalogProvider products={products}>
      <ProductListing title="Produk" crumbs={[{ label: "Home", href: "/" }, { label: "Produk" }]} {...props} />
    </CatalogProvider>,
  );
}
const names = () => screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;

beforeEach(() => stubMatchMedia(false));

describe("ProductListing", () => {
  it("lists visible products and brand filters", () => {
    setup();
    expect(heading()).toBe("Produk (4 Hasil)");
    expect(names()).toEqual(["Alpha", "Beta", "Gamma", "Delta"]);
    const filters = screen.getByRole("complementary", { name: "Filter produk" });
    expect(within(filters).queryByRole("checkbox", { name: "Zeta" })).toBeNull();
    expect(within(filters).getByRole("checkbox", { name: "Hoka" })).toBeTruthy();
  });

  it("narrows by gender and brand, and unchecking widens again", () => {
    setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Women" }));
    expect(names()).toEqual(["Beta"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Unisex" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Hoka" }));
    expect(names()).toEqual(["Beta", "Gamma"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Women" }));
    expect(names()).toEqual(["Gamma"]);
  });

  it("filters by query, gender prop, price and size ranges", () => {
    setup({ query: "a", gender: "Men" });
    expect((screen.getByRole("checkbox", { name: "Men" }) as HTMLInputElement).checked).toBe(true);
    expect(names()).toEqual(["Alpha"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Men" }));
    fireEvent.change(screen.getByRole("slider", { name: "Harga minimum" }), { target: { value: "1000000" } });
    expect(names()).toEqual(["Beta", "Gamma"]);
    expect(screen.getByText("IDR 1.000.000,00")).toBeTruthy();
    fireEvent.change(screen.getByRole("slider", { name: "Harga maksimum" }), { target: { value: "2500000" } });
    expect(names()).toEqual(["Beta"]);
    fireEvent.change(screen.getByRole("slider", { name: "Ukuran minimum" }), { target: { value: "39" } });
    expect(names()).toEqual([]);
    expect(screen.getByText(/Belum ada produk yang cocok/)).toBeTruthy();
    fireEvent.change(screen.getByRole("slider", { name: "Ukuran minimum" }), { target: { value: "30" } });
    fireEvent.change(screen.getByRole("slider", { name: "Ukuran maksimum" }), { target: { value: "37" } });
    expect(names()).toEqual([]);
  });

  it("Kids shows only kids' shoes; Dewasa adds the adult ones", () => {
    setup({ gender: "Kids" });
    expect((screen.getByRole("checkbox", { name: "Kids" }) as HTMLInputElement).checked).toBe(true);
    expect(names()).toEqual(["Delta"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Dewasa" }));
    expect(names()).toHaveLength(4);
  });

  it("filter groups toggle and start collapsed on small screens", () => {
    stubMatchMedia(true);
    setup();
    const gender = screen.getByRole("button", { name: "Gender" });
    expect(gender.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(gender);
    expect(gender.getAttribute("aria-expanded")).toBe("true");
  });
});
