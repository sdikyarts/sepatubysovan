import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminProduct } from "@/lib/admin-products";
import { makeProduct } from "@/test/fixtures";

const m = vi.hoisted(() => ({ refresh: vi.fn(), setVisible: vi.fn(), move: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh, push: vi.fn(), replace: vi.fn() }) }));
vi.mock("./actions", () => ({ setVisibleAction: m.setVisible, moveAction: m.move }));

import { ProductTable } from "./table";

const product = (o: Partial<AdminProduct> = {}): AdminProduct => ({ ...makeProduct(o), position: 0, updatedAt: "2026-12-01T00:00:00Z", ...o });
const products = [product(), product({ id: "b", name: "Kedua", image: "", visible: false, soldOut: ["41"] })];

beforeEach(() => vi.clearAllMocks());

describe("ProductTable", () => {
  it("shows an empty state", () => {
    render(<ProductTable products={[]} canReorder canToggle />);
    expect(screen.getByText(/Belum ada produk/)).toBeTruthy();
  });

  it("lists products with prices, sizes and photo placeholder", () => {
    render(<ProductTable products={products} canReorder={false} canToggle={false} />);
    expect(screen.getByRole("link", { name: "MRCX3FD" }).getAttribute("href")).toBe("/admin/produk/mrcx3fd");
    expect(screen.getByText("Belum ada foto")).toBeTruthy();
    expect(screen.getByText("Habis: 41")).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "Urutan" })).toBeNull();
    expect((screen.getByRole("button", { name: "Tampilkan MRCX3FD di toko" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("toggles visibility and reorders, refreshing after each", async () => {
    m.setVisible.mockResolvedValue({ ok: true });
    m.move.mockResolvedValue({ ok: true });
    render(<ProductTable products={products} canReorder canToggle />);
    const toggle = screen.getByRole("button", { name: "Tampilkan Kedua di toko" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    await waitFor(() => expect(m.refresh).toHaveBeenCalledTimes(1));
    expect(m.setVisible).toHaveBeenCalledWith("b", true);
    expect((screen.getByRole("button", { name: "Naikkan MRCX3FD" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Turunkan Kedua" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Turunkan MRCX3FD" }));
    await waitFor(() => expect(m.move).toHaveBeenCalledWith("mrcx3fd", "down"));
    await waitFor(() => expect(m.refresh).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole("button", { name: "Naikkan Kedua" }));
    await waitFor(() => expect(m.move).toHaveBeenCalledWith("b", "up"));
  });

  it("shows the error from a failed change", async () => {
    m.setVisible.mockResolvedValueOnce({ ok: false, error: "Tambahkan foto dulu." }).mockResolvedValueOnce({ ok: false });
    render(<ProductTable products={products} canReorder canToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan Kedua di toko" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Tambahkan foto dulu.");
    await waitFor(() => expect((screen.getByRole("button", { name: "Tampilkan Kedua di toko" }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan Kedua di toko" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Perubahan gagal disimpan."));
  });
});
