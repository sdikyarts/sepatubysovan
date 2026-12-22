import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminOrderRow } from "@/lib/admin-orders";

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/pesanan",
  useRouter: () => ({ replace: nav.replace, push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(nav.search),
}));

import { OrdersList } from "./list";
import { formatDate, formatDateTime, formatTime, statusTone } from "./format";

const counts = { Dibayar: 2, Dikemas: 1, Dikirim: 0, "Siap Diambil": 0, Selesai: 4, Dibatalkan: 0 };
const row: AdminOrderRow = {
  id: "SBS-20261201-1234", status: "Dibayar", shipping: "pickup", customerName: "Ani", customerEmail: "ani@test.com",
  total: 1789000, itemCount: 2, createdAt: "2026-12-01T03:05:00Z",
};
const fetchMock = vi.fn();
const json = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });

beforeEach(() => {
  nav.search = "";
  nav.replace.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("OrdersList", () => {
  it("shows loading, then the orders table with counts", async () => {
    fetchMock.mockResolvedValue(json({ orders: [row], counts }));
    render(<OrdersList />);
    expect(screen.getByText("Memuat pesanan...")).toBeTruthy();
    const link = await screen.findByRole("link", { name: row.id });
    expect(link.getAttribute("href")).toBe(`/admin/pesanan/${row.id}`);
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/orders?");
    expect(screen.getByText("Pick-Up (Semarang)")).toBeTruthy();
    expect(screen.getByText("IDR 1.789.000,00")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Semua 7" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Selesai 4" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("Dibayar", { selector: "span[data-tone]" }).dataset.tone).toBe("action");
  });

  it("shows an error with a retry button", async () => {
    fetchMock.mockResolvedValueOnce(json({}, false)).mockResolvedValueOnce(json({ orders: [], counts }));
    render(<OrdersList />);
    expect((await screen.findByRole("alert")).textContent).toContain("Pesanan gagal dimuat.");
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Belum ada pesanan.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tampilkan semua pesanan" })).toBeNull();
  });

  it("treats a network failure as an error", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<OrdersList />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("names the search in the empty message and can clear the filters", async () => {
    nav.search = "q=budi&status=Dikirim";
    fetchMock.mockResolvedValue(json({ orders: [], counts }));
    render(<OrdersList />);
    expect(await screen.findByText('Tidak ada pesanan yang cocok dengan "budi".')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/orders?status=Dikirim&q=budi");
    expect((screen.getByRole("searchbox", { name: "Cari pesanan" }) as HTMLInputElement).value).toBe("budi");
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan semua pesanan" }));
    expect(nav.replace).toHaveBeenCalledWith("/admin/pesanan");
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
  });

  it("names the status filter in the empty message", async () => {
    nav.search = "status=Dikirim";
    fetchMock.mockResolvedValue(json({ orders: [], counts }));
    render(<OrdersList />);
    expect(await screen.findByText("Tidak ada pesanan berstatus Dikirim.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Dikirim 0" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /^Semua/ }));
    expect(nav.replace).toHaveBeenCalledWith("/admin/pesanan");
  });

  it("puts the status tab and search into the URL", async () => {
    nav.search = "status=Dibayar";
    fetchMock.mockResolvedValue(json({ orders: [row], counts }));
    render(<OrdersList />);
    await screen.findByRole("link", { name: row.id });
    fireEvent.click(screen.getByRole("button", { name: "Selesai 4" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/admin/pesanan?status=Selesai");
    const box = screen.getByRole("searchbox", { name: "Cari pesanan" });
    fireEvent.change(box, { target: { value: "  ani  " } });
    fireEvent.click(screen.getByRole("button", { name: "Cari" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/admin/pesanan?status=Dibayar&q=ani");
    nav.replace.mockClear();
    fireEvent.change(box, { target: { value: "" } });
    expect(nav.replace).toHaveBeenCalledWith("/admin/pesanan?status=Dibayar");
  });
});

describe("format", () => {
  it("picks a tone per status", () => {
    expect(statusTone("Dikemas")).toBe("action");
    expect(statusTone("Selesai")).toBe("done");
    expect(statusTone("Dibatalkan")).toBe("cancelled");
    expect(statusTone("Dikirim")).toBe("moving");
  });

  it("formats dates in Jakarta time", () => {
    const iso = "2026-12-01T17:30:00Z";
    expect(formatDate(iso)).toBe("2 Des 2026");
    expect(formatTime(iso)).toBe("00:30 WIB");
    expect(formatDateTime(iso)).toBe("2 Des 2026, 00:30 WIB");
  });
});
