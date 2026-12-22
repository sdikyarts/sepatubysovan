import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeProduct } from "@/test/fixtures";
import Breadcrumb from "@/app/produk/Breadcrumb";
import { PageTitle, Price } from "@/app/cart/components";
import ProductCard from "./ProductCard";
import WishToggle from "./WishToggle";

describe("ProductCard", () => {
  it("shows brand, name, prices and links to the product", () => {
    render(<ul><ProductCard product={makeProduct()} /></ul>);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/produk/new-balance/men/mrcx3fd");
    expect(within(link).getByRole("heading", { name: "MRCX3FD" })).toBeTruthy();
    expect(within(link).getByText("New Balance / Men")).toBeTruthy();
    expect(within(link).getByText("IDR 1.789.000,00")).toBeTruthy();
    expect(within(link).getByText("IDR 3.399.000,00").tagName).toBe("DEL");
  });

  it("renders extra actions below the card", () => {
    render(<ul><ProductCard product={makeProduct()} actions={<button type="button">Tambah ke Cart</button>} /></ul>);
    expect(screen.getByRole("button", { name: "Tambah ke Cart" })).toBeTruthy();
  });
});

describe("WishToggle", () => {
  it("adds and removes the product, updating its label and pressed state", () => {
    render(<WishToggle productId="mrcx3fd" name="MRCX3FD" />);
    const add = screen.getByRole("button", { name: "Tambah MRCX3FD ke wishlist" });
    expect(add.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(add);
    const remove = screen.getByRole("button", { name: "Hapus MRCX3FD dari wishlist" });
    expect(remove.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(remove);
    expect(screen.getByRole("button", { name: "Tambah MRCX3FD ke wishlist" })).toBeTruthy();
  });
});

describe("Breadcrumb", () => {
  it("links earlier steps and marks the last one as the current page", () => {
    render(<Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Men" }, { label: "MRCX3FD", href: "/x" }]} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Beranda" }).getAttribute("href")).toBe("/");
    expect(within(nav).queryByRole("link", { name: "Men" })).toBeNull();
    expect(within(nav).queryByRole("link", { name: "MRCX3FD" })).toBeNull();
    expect(within(nav).getByText("MRCX3FD").getAttribute("aria-current")).toBe("page");
  });
});

describe("cart pieces", () => {
  it("formats prices and renders the page title", () => {
    render(<><Price value={795000} /><PageTitle title="Cart" subtitle="2 barang" /></>);
    expect(screen.getByText("IDR 795.000,00")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Cart" })).toBeTruthy();
    expect(screen.getByText("2 barang")).toBeTruthy();
  });
});
