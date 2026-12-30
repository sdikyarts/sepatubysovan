import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeProduct } from "@/test/fixtures";
import { useCart, useWishlist } from "@/lib/store";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const auth = vi.hoisted(() => ({ useSession: vi.fn() }));
vi.mock("@/lib/auth/client", () => ({ authClient: auth }));

import Navbar from "./Navbar";
import Footer from "./Footer";
import PageLoading from "./PageLoading";
import ProductRow from "./ProductRow";
import { CatalogProvider, useCatalog } from "./CatalogProvider";

beforeEach(() => {
  push.mockReset();
  auth.useSession.mockReturnValue({ data: null, isPending: false });
});

describe("Navbar", () => {
  it("toggles the mobile menu and search, and Escape closes them", () => {
    render(<Navbar />);
    const menu = screen.getByRole("button", { name: "Menu" });
    const search = screen.getByRole("button", { name: "Cari sepatu" });
    fireEvent.click(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(search);
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(search.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(search.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(search.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(menu);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Kategori" })).getByRole("link", { name: "Women" }));
    expect(menu.getAttribute("aria-expanded")).toBe("false");
  });

  it("links categories and nav buttons", () => {
    render(<Navbar />);
    const nav = screen.getByRole("navigation", { name: "Kategori" });
    expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/produk/men", "/produk/women", "/produk/unisex", "/produk/kids"]);
    expect(screen.getByRole("link", { name: "Cart" }).getAttribute("href")).toBe("/cart");
    expect(screen.getByRole("link", { name: "sepatubysovan beranda" }).getAttribute("href")).toBe("/");
  });

  it("offers Login while signed out and Profil once signed in", () => {
    const { rerender } = render(<Navbar />);
    expect(screen.getByRole("link", { name: "Login" }).getAttribute("href")).toBe("/login");
    expect(screen.queryByRole("link", { name: "Profil" })).toBeNull();
    auth.useSession.mockReturnValue({ data: { user: { id: "u1" } }, isPending: false });
    rerender(<Navbar />);
    expect(screen.getByRole("link", { name: "Profil" }).getAttribute("href")).toBe("/profil");
    expect(screen.queryByRole("link", { name: "Login" })).toBeNull();
  });

  it("hides the account button until the session is known", () => {
    auth.useSession.mockReturnValue({ data: null, isPending: true });
    render(<Navbar />);
    expect(screen.getByRole("link", { name: "Login" }).hasAttribute("data-checking")).toBe(true);
    expect(screen.getByRole("link", { name: "Cart" }).hasAttribute("data-checking")).toBe(false);
  });

  it("navigates to the search results on submit", () => {
    render(<Navbar />);
    const input = screen.getByRole("searchbox", { name: "Cari sepatu" });
    fireEvent.change(input, { target: { value: " hoka run " } });
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith("/produk?q=hoka%20run");
  });

  it("filters in place when given onQueryChange, and Enter opens all results", () => {
    const onQueryChange = vi.fn();
    render(<Navbar query="abc" onQueryChange={onQueryChange} />);
    const input = screen.getByRole("searchbox", { name: "Cari sepatu" }) as HTMLInputElement;
    expect(input.value).toBe("abc");
    fireEvent.change(input, { target: { value: "abcd" } });
    expect(onQueryChange).toHaveBeenCalledWith("abcd");
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith("/produk?q=abc");
  });

  it("shows wishlist and cart counts", () => {
    function Seed() {
      const cart = useCart();
      const wish = useWishlist();
      return <button type="button" onClick={() => { cart.add("a", "41", 60); cart.add("b", "42", 50); wish.toggle("a"); }}>seed</button>;
    }
    render(<><Navbar /><Seed /></>);
    fireEvent.click(screen.getByRole("button", { name: "seed" }));
    expect(screen.getByRole("link", { name: "Wishlist, 1 item" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Cart, 110 item" })).toBeTruthy();
    expect(screen.getByText("99+")).toBeTruthy();
  });

  it("switches from the dark to light look once scrolled past the hero", () => {
    const hero = document.createElement("div");
    hero.setAttribute("data-navbar-hero", "");
    document.body.appendChild(hero);
    let bottom = 500;
    hero.getBoundingClientRect = () => ({ bottom } as DOMRect);
    render(<Navbar variant="dark" />);
    const logo = () => screen.getByRole("link", { name: "sepatubysovan beranda" }).querySelector("img")!.getAttribute("src")!;
    expect(logo()).toContain("logo.svg");
    expect(logo()).not.toContain("logo-light");
    bottom = -10;
    act(() => { window.dispatchEvent(new Event("scroll")); });
    expect(logo()).toContain("logo-light");
    hero.remove();
  });

  it("dark variant without a hero stays dark", () => {
    render(<Navbar variant="dark" />);
    expect(screen.getByRole("link", { name: "sepatubysovan beranda" }).querySelector("img")!.getAttribute("src")).not.toContain("logo-light");
  });
});

describe("Footer and PageLoading", () => {
  it("renders footer columns with links and plain items", () => {
    render(<Footer />);
    expect(screen.getByRole("heading", { name: "Belanja" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Riwayat Pesanan" }).getAttribute("href")).toBe("/profil/riwayat-pesanan");
    expect(screen.getByRole("link", { name: "FAQ" }).getAttribute("href")).toBe("/bantuan#faq");
    expect(screen.getByText(/2026 sepatubysovan/)).toBeTruthy();
  });

  it("offers Profil instead of Login and Daftar once signed in, and links the shop's contacts", () => {
    const { rerender } = render(<Footer />);
    expect(screen.getByRole("link", { name: "Daftar" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "@sepatubysovan" }).map((a) => a.getAttribute("href"))).toEqual(["https://www.instagram.com/sepatubysovan/", "https://www.threads.com/@sepatubysovan"]);
    auth.useSession.mockReturnValue({ data: { user: { id: "u1" } }, isPending: false });
    rerender(<Footer />);
    expect(screen.queryByRole("link", { name: "Daftar" })).toBeNull();
    expect(screen.getByRole("link", { name: "Profil" })).toBeTruthy();
  });

  it("shows a loading main between navbar and footer", () => {
    render(<PageLoading />);
    expect(screen.getByRole("main").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Memuat...")).toBeTruthy();
    expect(screen.getByRole("contentinfo")).toBeTruthy();
  });
});

describe("ProductRow", () => {
  it("makes wrapped items inert and disconnects on unmount", () => {
    const disconnect = vi.fn();
    let callback: () => void = () => {};
    vi.stubGlobal("ResizeObserver", class { constructor(cb: () => void) { callback = cb; } observe() {} disconnect = disconnect; });
    const { unmount } = render(<ProductRow><li>a</li><li>b</li></ProductRow>);
    const [a, b] = screen.getAllByRole("listitem");
    expect(b.inert).toBe(false);
    Object.defineProperty(b, "offsetTop", { value: 300 });
    callback();
    expect(a.inert).toBe(false);
    expect(b.inert).toBe(true);
    unmount();
    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("CatalogProvider", () => {
  it("exposes all, visible and find", () => {
    function Probe() {
      const c = useCatalog();
      return <p>{c.all.length}-{c.visible.length}-{c.find("b")?.name}-{String(c.find("zz"))}</p>;
    }
    render(<CatalogProvider products={[makeProduct({ id: "a" }), makeProduct({ id: "b", name: "Bee", visible: false })]}><Probe /></CatalogProvider>);
    expect(screen.getByText("2-1-Bee-undefined")).toBeTruthy();
  });
});
