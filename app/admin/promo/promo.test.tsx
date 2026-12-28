import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminPromo } from "@/lib/admin-promos";

const m = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), create: vi.fn(), update: vi.fn(), setActive: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: m.push, refresh: m.refresh }) }));
vi.mock("./actions", () => ({ createPromoAction: m.create, updatePromoAction: m.update, setPromoActiveAction: m.setActive }));

import { NewPromo, PromoEditor } from "./editor";
import { PromoTable } from "./table";

const promo: AdminPromo = {
  code: "HEMAT10", kind: "percent", value: 10, maxDiscount: 50_000, minSubtotal: 200_000, startsOn: "2027-01-01", endsOn: "2027-01-31",
  usageLimit: 100, oncePerCustomer: true, active: true, used: 12, discountGiven: 480_000,
  createdBy: "Rina", createdAt: "2026-12-28T03:00:00Z", updatedBy: "Budi", updatedAt: "2026-12-29T03:00:00Z",
};
const today = "2027-01-10";
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  vi.resetAllMocks();
});

describe("PromoTable", () => {
  it("shows each code's status, rule, period and use", () => {
    render(<PromoTable promos={[promo, { ...promo, code: "LAMA", kind: "amount", value: 25_000, maxDiscount: null, endsOn: "2027-01-02", usageLimit: null }]} today={today} canManage />);
    expect(screen.getByRole("link", { name: "HEMAT10" }).getAttribute("href")).toBe("/admin/promo/HEMAT10");
    expect(screen.getByText("Aktif")).toBeTruthy();
    expect(screen.getByText("Berakhir")).toBeTruthy();
    expect(screen.getByText("Maksimal IDR 50.000,00")).toBeTruthy();
    expect(screen.getByText("1 Jan 2027 sampai 31 Jan 2027")).toBeTruthy();
    expect(screen.getByText("12 dari 100 pesanan")).toBeTruthy();
  });
  it("switches a code off, and shows why when that fails", async () => {
    m.setActive.mockResolvedValue({ ok: false, error: "Sesi berakhir. Masuk lagi." });
    render(<PromoTable promos={[promo]} today={today} canManage />);
    fireEvent.click(screen.getByRole("button", { name: "Izinkan HEMAT10 dipakai" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Sesi berakhir. Masuk lagi.");
    expect(m.setActive).toHaveBeenCalledWith("HEMAT10", false);
  });
  it("hides the switch from view-only roles and explains an empty list", () => {
    const { rerender } = render(<PromoTable promos={[promo]} today={today} canManage={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<PromoTable promos={[]} today={today} canManage={false} />);
    expect(screen.getByText(/Owner atau Admin Toko/)).toBeTruthy();
    rerender(<PromoTable promos={[]} today={today} canManage />);
    expect(screen.getByText(/tombol Buat Kode Promo/)).toBeTruthy();
  });
});

describe("NewPromo", () => {
  it("cleans the code, previews the discount and returns to the list", async () => {
    m.create.mockResolvedValue({ ok: true });
    render(<NewPromo today={today} />);
    type("Kode", "hemat 10!");
    type("Besar potongan (%)", "10%");
    expect(screen.getByText("Contoh: belanja IDR 1.000.000,00 dipotong IDR 100.000,00.")).toBeTruthy();
    type(/Potongan maksimal/, "50.000");
    expect(screen.getByText("Contoh: belanja IDR 1.000.000,00 dipotong IDR 50.000,00.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Buat kode promo" }));
    await waitFor(() => expect(m.push).toHaveBeenCalledWith("/admin/promo"));
    expect(m.create).toHaveBeenCalledWith(expect.objectContaining({ code: "HEMAT10", kind: "percent", value: "10", maxDiscount: "50000", startsOn: today }));
  });
  it("clears the value when the kind changes, and keeps the form after an error", async () => {
    m.create.mockRejectedValue(new Error("offline"));
    render(<NewPromo today={today} />);
    type("Kode", "HEMAT");
    type("Besar potongan (%)", "10");
    type("Jenis potongan", "amount");
    expect((screen.getByLabelText("Besar potongan (IDR)") as HTMLInputElement).value).toBe("");
    expect(screen.queryByLabelText(/Potongan maksimal/)).toBeNull();
    type("Besar potongan (IDR)", "25000");
    fireEvent.click(screen.getByRole("button", { name: "Buat kode promo" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Koneksi terputus. Coba simpan lagi.");
    expect((screen.getByLabelText("Kode") as HTMLInputElement).value).toBe("HEMAT");
    expect(m.push).not.toHaveBeenCalled();
  });
});

describe("PromoEditor", () => {
  it("saves changes and shows usage and who made them", async () => {
    m.update.mockResolvedValue({ ok: true });
    render(<PromoEditor promo={promo} today={today} canManage />);
    expect(screen.getByText("IDR 480.000,00")).toBeTruthy();
    expect(screen.getByText("Budi")).toBeTruthy();
    expect(screen.queryByLabelText("Kode")).toBeNull();
    type("Hari terakhir (opsional)", "");
    fireEvent.click(screen.getByLabelText("Satu kali per akun"));
    fireEvent.click(screen.getByRole("button", { name: "Simpan aturan" }));
    expect(await screen.findByText("Tersimpan.")).toBeTruthy();
    expect(m.update).toHaveBeenCalledWith("HEMAT10", expect.objectContaining({ endsOn: "", oncePerCustomer: false }));
    expect(m.refresh).toHaveBeenCalled();
  });
  it("is read-only without promos.manage", () => {
    render(<PromoEditor promo={{ ...promo, updatedAt: promo.createdAt }} today={today} canManage={false} />);
    expect(screen.getByText("Role Anda hanya bisa melihat kode promo.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText("Diubah")).toBeNull();
  });
});

it("groups thousands while the form keeps plain digits", async () => {
  m.create.mockResolvedValue({ ok: true });
  render(<NewPromo today={today} />);
  type("Kode", "HEMAT");
  type("Jenis potongan", "amount");
  type("Besar potongan (IDR)", "1250000");
  expect((screen.getByLabelText("Besar potongan (IDR)") as HTMLInputElement).value).toBe("1.250.000");
  fireEvent.click(screen.getByRole("button", { name: "Buat kode promo" }));
  await waitFor(() => expect(m.create).toHaveBeenCalledWith(expect.objectContaining({ value: "1250000" })));
});

it("edits a nominal code with a minimum and quota, and reports a refused change", async () => {
  m.update.mockResolvedValue({ ok: false, error: "Kode promo tidak ditemukan." });
  render(<PromoEditor promo={{ ...promo, kind: "amount", value: 25_000, maxDiscount: null, minSubtotal: 0, endsOn: null, usageLimit: null }} today="2026-12-30" canManage />);
  expect(screen.getByText("Terjadwal")).toBeTruthy();
  type("Belanja minimal (IDR, opsional)", "100000");
  type("Mulai berlaku", "2027-02-01");
  type("Kuota pemakaian (opsional)", "50");
  fireEvent.click(screen.getByRole("button", { name: "Simpan aturan" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Kode promo tidak ditemukan.");
  expect(m.update).toHaveBeenCalledWith("HEMAT10", expect.objectContaining({ minSubtotal: "100000", startsOn: "2027-02-01", usageLimit: "50", endsOn: "" }));
  expect(m.refresh).not.toHaveBeenCalled();
});

it("turns a code back on and refreshes the list", async () => {
  m.setActive.mockResolvedValue({ ok: true });
  render(<PromoTable promos={[{ ...promo, active: false }]} today={today} canManage />);
  expect(screen.getByText("Nonaktif")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Izinkan HEMAT10 dipakai" }));
  await waitFor(() => expect(m.refresh).toHaveBeenCalled());
  expect(m.setActive).toHaveBeenCalledWith("HEMAT10", true);
  expect(screen.queryByRole("alert")).toBeNull();
});
