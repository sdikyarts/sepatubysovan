import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminProduct } from "@/lib/admin-products";
import { makeProduct } from "@/test/fixtures";

const m = vi.hoisted(() => ({
  refresh: vi.fn(), details: vi.fn(), stock: vi.fn(), visible: vi.fn(), images: vi.fn(), presign: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh, push: vi.fn(), replace: vi.fn() }) }));
vi.mock("../actions", () => ({
  updateDetailsAction: m.details, updateStockAction: m.stock, setVisibleAction: m.visible,
  setImagesAction: m.images, presignPhotoAction: m.presign,
}));

import { ProductEditor } from "./editor";

const product = (o: Partial<AdminProduct> = {}): AdminProduct => ({
  ...makeProduct({ images: ["/a.png", "/b.png", "/c.png"], sizes: ["41", "42"], soldOut: ["42"], details: [["Warna", "Black"]] }),
  position: 0, updatedAt: "2026-12-01T00:00:00Z", ...o,
});
const all = { edit: true, stock: true, photos: true, visibility: true };
const none = { edit: false, stock: false, photos: false, visibility: false };
const fetchMock = vi.fn();
const section = (name: string) => screen.getByRole("region", { name });
const btn = (name: string, root: HTMLElement = document.body) => within(root).getByRole("button", { name }) as HTMLButtonElement;

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("ProductEditor", () => {
  it("shows a read-only view for a role without edit rights", () => {
    render(<ProductEditor product={product({ visible: false, images: [], soldOut: undefined })} can={none} />);
    expect(screen.getByText("Tersembunyi", { selector: "span" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Lihat di toko" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Duplikat produk" })).toBeNull();
    expect(screen.getAllByText("Role Anda hanya bisa melihat bagian ini.")).toHaveLength(3);
    expect(screen.getByText("Role Anda tidak bisa mengubah tampilan produk.")).toBeTruthy();
    expect(screen.getByText("Tambahkan minimal satu foto sebelum menampilkan produk.")).toBeTruthy();
    expect(screen.getByText(/Belum ada foto/)).toBeTruthy();
    expect(screen.queryByLabelText("Ukuran lain")).toBeNull();
    expect(screen.queryByLabelText("Tambah foto")).toBeNull();
  });

  it("saves details and refreshes", async () => {
    m.details.mockResolvedValueOnce({ ok: true, data: null }).mockResolvedValueOnce({ ok: false, error: "Gagal." });
    render(<ProductEditor product={product()} can={all} />);
    expect(screen.getByRole("link", { name: "Lihat di toko" }).getAttribute("href")).toBe("/produk/new-balance/men/mrcx3fd");
    expect(screen.getByRole("link", { name: "Duplikat produk" }).getAttribute("href")).toBe("/admin/produk/baru?dari=mrcx3fd");
    fireEvent.click(btn("Simpan detail"));
    expect(await screen.findByText("Tersimpan.")).toBeTruthy();
    expect(m.details).toHaveBeenCalledWith("mrcx3fd", expect.objectContaining({ name: "MRCX3FD", details: [["Warna", "Black"]] }));
    expect(m.refresh).toHaveBeenCalledTimes(1);
    fireEvent.click(btn("Simpan detail"));
    expect((await screen.findByRole("alert")).textContent).toBe("Gagal.");
    expect(m.refresh).toHaveBeenCalledTimes(1);
  });

  it("toggles visibility", async () => {
    m.visible.mockResolvedValueOnce({ ok: true, data: null }).mockResolvedValueOnce({ ok: false, error: "Tidak bisa." });
    render(<ProductEditor product={product()} can={all} />);
    const panel = section("Tampilan di Toko");
    const toggle = btn("Tampil", panel);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle);
    expect(await within(panel).findByText("Tersimpan.")).toBeTruthy();
    expect(m.visible).toHaveBeenCalledWith("mrcx3fd", false);
    expect(m.refresh).toHaveBeenCalled();
    fireEvent.click(toggle);
    expect((await within(panel).findByRole("alert")).textContent).toBe("Tidak bisa.");
  });

  it("edits sizes, sold-out chips and custom sizes", async () => {
    m.stock.mockResolvedValue({ ok: true, data: null });
    render(<ProductEditor product={product()} can={all} />);
    const panel = section("Ukuran dan Stok");
    const [sold, soldOutGroup] = within(panel).getAllByRole("group");
    const save = btn("Simpan ukuran", panel);
    expect(save.disabled).toBe(true);
    expect(within(soldOutGroup).getAllByRole("button").map((b) => b.textContent)).toEqual(["41", "42"]);
    expect(btn("Ukuran 42 habis", panel).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(btn("Ukuran 41 tersedia", panel));
    expect(btn("Ukuran 41 habis", panel)).toBeTruthy();
    fireEvent.click(btn("Ukuran 41 habis", panel));
    // Removing a size also drops it from sold out.
    fireEvent.click(within(sold).getByRole("button", { name: "42" }));
    expect(within(soldOutGroup).getAllByRole("button").map((b) => b.textContent)).toEqual(["41"]);
    fireEvent.click(within(sold).getByRole("button", { name: "44" }));

    const custom = within(panel).getByLabelText("Ukuran lain");
    fireEvent.change(custom, { target: { value: " 42.5 " } });
    fireEvent.click(btn("Tambah", panel));
    expect((custom as HTMLInputElement).value).toBe("");
    fireEvent.click(btn("Tambah", panel));
    expect(within(sold).getByRole("button", { name: "42.5" }).getAttribute("aria-pressed")).toBe("true");

    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    expect(await within(panel).findByText("Tersimpan.")).toBeTruthy();
    expect(m.stock).toHaveBeenCalledWith("mrcx3fd", ["41", "42.5", "44"], []);
    expect(m.refresh).toHaveBeenCalled();
  });

  it("reorders, promotes and deletes photos", async () => {
    m.images.mockResolvedValue({ ok: true, data: null });
    render(<ProductEditor product={product()} can={all} />);
    const panel = section("Foto");
    expect(within(panel).getByText("Foto utama")).toBeTruthy();
    expect(btn("Geser foto 1 ke kiri", panel).disabled).toBe(true);
    expect(btn("Geser foto 3 ke kanan", panel).disabled).toBe(true);
    fireEvent.click(within(panel).getAllByRole("button", { name: "Jadikan utama" })[1]);
    expect(await within(panel).findByText("Foto utama diganti.")).toBeTruthy();
    expect(m.images).toHaveBeenLastCalledWith("mrcx3fd", ["/c.png", "/a.png", "/b.png"]);
    fireEvent.click(btn("Geser foto 2 ke kiri", panel));
    await waitFor(() => expect(m.images).toHaveBeenLastCalledWith("mrcx3fd", ["/b.png", "/a.png", "/c.png"]));
    fireEvent.click(btn("Geser foto 1 ke kanan", panel));
    await waitFor(() => expect(m.images).toHaveBeenLastCalledWith("mrcx3fd", ["/b.png", "/a.png", "/c.png"]));
    fireEvent.click(btn("Hapus foto 2", panel));
    expect(await within(panel).findByText("Foto dihapus.")).toBeTruthy();
    expect(m.images).toHaveBeenLastCalledWith("mrcx3fd", ["/a.png", "/c.png"]);
  });

  it("uploads a photo through the presigned form", async () => {
    m.presign.mockResolvedValue({ ok: true, data: { url: "https://s3/upload", fields: { key: "k" }, publicUrl: "https://cdn/new.png" } });
    m.images.mockResolvedValue({ ok: true, data: null });
    fetchMock.mockResolvedValue({ ok: true });
    render(<ProductEditor product={product()} can={all} />);
    const input = screen.getByLabelText("Tambah foto");
    fireEvent.change(input, { target: { files: [] } });
    expect(m.presign).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } });
    expect(await screen.findByText("Foto ditambahkan.")).toBeTruthy();
    expect(m.presign).toHaveBeenCalledWith("mrcx3fd", "image/png");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://s3/upload");
    expect((init.body as FormData).get("key")).toBe("k");
    expect(m.images).toHaveBeenCalledWith("mrcx3fd", ["/a.png", "/b.png", "/c.png", "https://cdn/new.png"]);
  });

  it("reports upload failures", async () => {
    render(<ProductEditor product={product()} can={all} />);
    const panel = section("Foto");
    const input = within(panel).getByLabelText("Tambah foto");
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 6 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [big] } });
    expect((await within(panel).findByRole("alert")).textContent).toBe("Ukuran foto maksimal 5 MB.");

    const file = new File(["x"], "a.png", { type: "image/png" });
    m.presign.mockResolvedValueOnce({ ok: false, error: "Format tidak didukung." });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(within(panel).getByRole("alert").textContent).toBe("Format tidak didukung."));

    m.presign.mockResolvedValue({ ok: true, data: { url: "u", fields: {}, publicUrl: "p" } });
    fetchMock.mockResolvedValueOnce({ ok: false });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(within(panel).getByRole("alert").textContent).toMatch(/^Unggah foto gagal. Pastikan/));

    fetchMock.mockRejectedValueOnce("boom");
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(within(panel).getByRole("alert").textContent).toBe("Unggah foto gagal."));
  });
});
