import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminOrder } from "@/lib/admin-orders";
import type { Permission, StaffAccess } from "@/lib/permissions";
import { makeProduct } from "@/test/fixtures";

const nav = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: nav.refresh, push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/app/cart/components", () => ({ PaymentLogo: ({ id }: { id: string }) => <span>pay:{id}</span> }));
vi.mock("@/app/components/CatalogProvider", () => {
  const product = makeProduct();
  return { useCatalog: () => ({ find: (id: string) => (id === product.id ? product : undefined) }) };
});

import { OrderDetail } from "./detail";

const baseOrder: AdminOrder = {
  id: "SBS-1", status: "Dibayar", shipping: "reguler", payment: "bca",
  contact: { name: "Ani", email: "ani@test.com", phone: "0812", taxInvoice: false },
  address: { street: "Jl. Mawar 1", province: "Jawa Tengah", city: "Semarang", district: "Tembalang", postalCode: "50275", note: "" },
  shippingCost: 0, promoCode: null, discount: 0, total: 1789000, courier: null, trackingNumber: null, createdAt: "2026-12-01T03:00:00Z", updatedAt: "2026-12-01T03:00:00Z",
  items: [{ productId: "mrcx3fd", size: "42", quantity: 1, unitPrice: 1789000 }, { productId: "gone", size: "40", quantity: 1, unitPrice: 0 }],
  account: { id: "u-ani", name: "Ani A", email: "ani.a@test.com" },
  events: [{ status: "Dibayar", note: null, actorName: null, createdAt: "2026-12-01T03:00:00Z" }],
};
const ALL: Permission[] = ["orders.view", "orders.update_status", "orders.cancel", "orders.edit_tracking"];
const access = (permissions: Permission[] = ALL, isOwner = false): StaffAccess => ({ roleId: "r", roleName: "Tim", isOwner, permissions });
const res = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });

const fetchMock = vi.fn();
let state: { order: AdminOrder; access: StaffAccess };
function serve(order: Partial<AdminOrder> = {}, acc = access()) {
  state = { order: { ...baseOrder, ...order }, access: acc };
  fetchMock.mockImplementation(async (url: string) =>
    url === "/api/admin/me" ? res({ access: state.access }) : res({ order: state.order }));
}

beforeEach(() => {
  fetchMock.mockReset();
  nav.refresh.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

const actions = () => screen.getByRole("complementary", { name: "Tindakan" });

describe("OrderDetail loading", () => {
  it("shows not found for a 404", async () => {
    fetchMock.mockResolvedValue(res({}, 404));
    render(<OrderDetail id="SBS-X" />);
    expect(screen.getByText("Memuat pesanan...")).toBeTruthy();
    expect(await screen.findByText("Pesanan SBS-X tidak ditemukan.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kembali ke daftar pesanan" }).getAttribute("href")).toBe("/admin/pesanan");
  });

  it("shows an error and retries", async () => {
    fetchMock.mockResolvedValue(res({}, 500));
    render(<OrderDetail id="SBS-1" />);
    expect((await screen.findByRole("alert")).textContent).toContain("Pesanan gagal dimuat.");
    serve();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "SBS-1" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/orders/SBS-1");
  });

  it("renders items, totals, customer, address and history", async () => {
    serve({ shippingCost: 25000, shipping: "express", courier: "JNE", trackingNumber: "R1", status: "Dikirim",
      events: [{ status: "Dikirim", note: "cepat", actorName: "Rina", createdAt: "2026-12-02T03:00:00Z" }] });
    render(<OrderDetail id="SBS-1" />);
    await screen.findByRole("heading", { name: "SBS-1" });
    expect(screen.getByText("MRCX3FD")).toBeTruthy();
    expect(screen.getByText("gone")).toBeTruthy();
    expect(screen.getByText("IDR 25.000,00")).toBeTruthy();
    expect(screen.getByText("Ani A · ani.a@test.com")).toBeTruthy();
    expect(screen.getByText("Tidak")).toBeTruthy();
    expect(screen.getByText("Jl. Mawar 1")).toBeTruthy();
    expect(screen.getByText("JNE")).toBeTruthy();
    expect(screen.getByText("pay:bca")).toBeTruthy();
    expect(screen.getByText(/Rina · cepat/)).toBeTruthy();
  });

  it("renders a pickup order without address", async () => {
    serve({ shipping: "pickup", address: null, contact: { ...baseOrder.contact, taxInvoice: true } });
    render(<OrderDetail id="SBS-1" />);
    expect(await screen.findByText("Diambil di Toko Semarang")).toBeTruthy();
    expect(screen.getByText("Gratis")).toBeTruthy();
    expect(screen.getByText("Ya")).toBeTruthy();
    expect(screen.getByText(/WIB · Customer$/)).toBeTruthy();
  });
});

describe("OrderDetail actions", () => {
  it("advances to the next step and refreshes", async () => {
    serve();
    render(<OrderDetail id="SBS-1" />);
    const button = await screen.findByRole("button", { name: "Tandai Dikemas" });
    fetchMock.mockResolvedValueOnce(res({ order: { ...state.order, status: "Dikemas" } }));
    fireEvent.click(button);
    expect(await screen.findByRole("button", { name: "Tandai Dikirim" })).toBeTruthy();
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe("/api/admin/orders/SBS-1/status");
    expect(JSON.parse(init.body)).toMatchObject({ from: "Dibayar", to: "Dikemas" });
    expect(nav.refresh).toHaveBeenCalled();
  });

  it("asks for courier and tracking number before Dikirim and shows server errors", async () => {
    serve({ status: "Dikemas" });
    render(<OrderDetail id="SBS-1" />);
    fireEvent.change(await screen.findByLabelText("Kurir"), { target: { value: "JNE" } });
    fireEvent.change(screen.getByLabelText("Nomor resi"), { target: { value: "R123" } });
    fetchMock.mockResolvedValueOnce(res({ error: "Nomor resi wajib diisi." }, 400));
    fireEvent.click(screen.getByRole("button", { name: "Tandai Dikirim" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Nomor resi wajib diisi.");
    expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body)).toMatchObject({ to: "Dikirim", courier: "JNE", trackingNumber: "R123" });
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => { throw new Error("no json"); } });
    fireEvent.click(screen.getByRole("button", { name: "Tandai Dikirim" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Perubahan gagal disimpan. Coba lagi."));
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(screen.getByRole("button", { name: "Tandai Dikirim" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Perubahan gagal disimpan. Periksa koneksi lalu coba lagi."));
  });

  it("edits tracking on a shipped order", async () => {
    serve({ status: "Dikirim", courier: "JNE", trackingNumber: "R1" });
    render(<OrderDetail id="SBS-1" />);
    const save = await screen.findByRole("button", { name: "Simpan perubahan resi" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Batalkan pesanan" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Nomor resi"), { target: { value: "R2" } });
    fetchMock.mockResolvedValueOnce(res({ order: { ...state.order, trackingNumber: "R2" } }));
    fireEvent.click(save);
    await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe("/api/admin/orders/SBS-1/tracking");
    expect(init.method).toBe("PUT");
  });

  it("confirms before cancelling", async () => {
    serve();
    render(<OrderDetail id="SBS-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Batalkan pesanan" }));
    const confirm = screen.getByRole("group", { name: "Konfirmasi pembatalan" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Jangan batalkan" }));
    fireEvent.click(screen.getByRole("button", { name: "Batalkan pesanan" }));
    fetchMock.mockResolvedValueOnce(res({ order: { ...state.order, status: "Dibatalkan" } }));
    fireEvent.click(screen.getByRole("button", { name: "Ya, batalkan" }));
    expect(await screen.findByText("Pesanan ini sudah dibatalkan.")).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body).to).toBe("Dibatalkan");
  });

  it("says when the order is finished", async () => {
    serve({ status: "Selesai" });
    render(<OrderDetail id="SBS-1" />);
    expect(await screen.findByText("Pesanan ini sudah selesai.")).toBeTruthy();
  });

  it("explains when the role cannot change the status", async () => {
    serve({ status: "Dikirim" }, access(["orders.view"]));
    render(<OrderDetail id="SBS-1" />);
    expect(await screen.findByText("Langkah berikutnya: Selesai. Role Anda tidak bisa mengubah status pesanan.")).toBeTruthy();
    expect(within(actions()).queryAllByRole("button")).toHaveLength(0);
  });

  it("hides the Dikirim step without the tracking permission", async () => {
    serve({ status: "Dikemas" }, access(["orders.view", "orders.update_status", "orders.cancel"]));
    render(<OrderDetail id="SBS-1" />);
    await screen.findByRole("button", { name: "Batalkan pesanan" });
    expect(screen.queryByRole("button", { name: "Tandai Dikirim" })).toBeNull();
    expect(screen.queryByLabelText("Kurir")).toBeNull();
  });

  it("lets an owner do everything", async () => {
    serve({ shipping: "pickup", status: "Dikemas", address: null }, access([], true));
    render(<OrderDetail id="SBS-1" />);
    expect(await screen.findByRole("button", { name: "Tandai Siap Diambil" })).toBeTruthy();
  });
});
