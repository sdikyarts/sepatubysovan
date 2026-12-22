import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/admin", push: vi.fn(), refresh: vi.fn(), signOut: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push, refresh: nav.refresh, replace: vi.fn() }),
}));
vi.mock("@/lib/auth/client", () => ({ authClient: { signOut: nav.signOut } }));

import { AdminNav, AdminSidebar, AdminSignOut } from "./nav";

const expanded = (el: HTMLElement) => el.getAttribute("aria-expanded");

beforeEach(() => {
  nav.pathname = "/admin";
  vi.clearAllMocks();
});

describe("AdminNav", () => {
  it("lists only the pages the role may open", () => {
    render(<AdminNav permissions={["orders.view"]} />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Beranda", "Pesanan"]);
    expect(screen.getByRole("link", { name: "Beranda" }).getAttribute("aria-current")).toBe("page");
  });

  it("marks the current section and shows the needs-action count", () => {
    nav.pathname = "/admin/pesanan/SBS-1";
    render(<AdminNav permissions={["orders.view", "products.view", "customers.view", "staff.manage"]} needsAction={3} />);
    const orders = screen.getByRole("link", { name: "Pesanan, 3 perlu diproses" });
    expect(orders.getAttribute("aria-current")).toBe("page");
    expect(orders.textContent).toBe("Pesanan3");
    expect(screen.getByRole("link", { name: "Beranda" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Beranda", "Pesanan3", "Produk", "Customer", "Staf"]);
  });

  it("caps the count at 99+", () => {
    render(<AdminNav permissions={["orders.view"]} needsAction={150} />);
    expect(screen.getByRole("link", { name: /Pesanan/ }).textContent).toBe("Pesanan99+");
  });
});

describe("AdminSignOut", () => {
  it("signs out and goes to the login page", async () => {
    let resolve!: () => void;
    nav.signOut.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    render(<AdminSignOut />);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    expect((screen.getByRole("button", { name: "Keluar..." }) as HTMLButtonElement).disabled).toBe(true);
    resolve();
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/login"));
    expect(nav.refresh).toHaveBeenCalled();
  });
});

describe("AdminSidebar", () => {
  const props = { user: { name: "Rina", email: "rina@test.com" }, roleName: "Kasir", permissions: ["orders.view" as const] };

  it("shows the account and toggles the mobile menu, closing on Escape", () => {
    render(<AdminSidebar {...props} needsAction={120} />);
    expect(screen.getByText("Rina")).toBeTruthy();
    expect(screen.getByText("rina@test.com")).toBeTruthy();
    expect(screen.getByText("Kasir")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ke Toko" }).getAttribute("href")).toBe("/");
    const toggle = screen.getByRole("button", { name: "Menu admin" });
    expect(toggle.textContent).toBe("99+");
    expect(expanded(toggle)).toBe("false");
    fireEvent.click(toggle);
    expect(expanded(toggle)).toBe("true");
    fireEvent.keyDown(window, { key: "a" });
    expect(expanded(toggle)).toBe("true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(expanded(toggle)).toBe("false");
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(expanded(toggle)).toBe("false");
  });

  it("closes the menu after navigating", () => {
    const { rerender } = render(<AdminSidebar {...props} needsAction={0} />);
    const toggle = screen.getByRole("button", { name: "Menu admin" });
    expect(toggle.textContent).toBe("");
    fireEvent.click(toggle);
    expect(expanded(toggle)).toBe("true");
    nav.pathname = "/admin/pesanan";
    rerender(<AdminSidebar {...props} needsAction={0} />);
    expect(expanded(toggle)).toBe("false");
  });
});
