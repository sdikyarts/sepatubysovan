import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role, StaffMember } from "@/lib/admin-staff";

const m = vi.hoisted(() => ({
  refresh: vi.fn(), add: vi.fn(), change: vi.fn(), remove: vi.fn(), create: vi.fn(), update: vi.fn(), del: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh, push: vi.fn(), replace: vi.fn() }) }));
vi.mock("./actions", () => ({
  addStaffAction: m.add, changeRoleAction: m.change, removeStaffAction: m.remove,
  createRoleAction: m.create, updateRoleAction: m.update, deleteRoleAction: m.del,
}));

import { RolesPanel, StaffPanel } from "./manage";

const roles: Role[] = [
  { id: "owner", name: "Owner", description: "", permissions: [], isOwner: true, memberCount: 1 },
  { id: "kasir", name: "Kasir", description: "Jaga toko", permissions: ["orders.view", "staff.manage"], isOwner: false, memberCount: 1 },
];
const members: StaffMember[] = [
  { userId: "u1", name: "Sovan", email: "sovan@test.com", roleId: "owner", roleName: "Owner", isOwner: true, addedBy: null, createdAt: "2026-12-01T03:00:00Z" },
  { userId: "u2", name: "Rina", email: "rina@test.com", roleId: "kasir", roleName: "Kasir", isOwner: false, addedBy: "Sovan", createdAt: "2026-12-01T03:00:00Z" },
];
const ok = { ok: true, data: null };
const fail = (error: string) => ({ ok: false, error });
const options = (el: HTMLElement) => within(el).getAllByRole("option").map((o) => o.textContent);

beforeEach(() => vi.clearAllMocks());

describe("StaffPanel", () => {
  it("lists staff; a non-owner cannot touch the Owner nor hand out Owner", () => {
    render(<StaffPanel members={members} roles={roles} meId="u2" meIsOwner={false} />);
    expect(screen.getByRole("heading", { name: "Staf (2)" })).toBeTruthy();
    expect(screen.getByText("Rina (Anda)")).toBeTruthy();
    expect(screen.getByText("lewat skrip")).toBeTruthy();
    expect(screen.getByText("oleh Sovan")).toBeTruthy();
    expect((screen.getByLabelText("Role Sovan") as HTMLSelectElement).disabled).toBe(true);
    expect(options(screen.getByLabelText("Role Sovan"))).toEqual(["Owner", "Kasir"]);
    expect(options(screen.getByLabelText("Role Rina"))).toEqual(["Kasir"]);
    expect(options(screen.getByLabelText("Role", { selector: "#staff-role" }))).toEqual(["Kasir"]);
    expect((screen.getAllByRole("button", { name: "Cabut akses" })[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it("adds staff and clears the email on success", async () => {
    m.add.mockResolvedValueOnce(fail("Akun tidak ditemukan.")).mockResolvedValueOnce(ok);
    render(<StaffPanel members={members} roles={roles} meId="u1" meIsOwner />);
    const select = screen.getByLabelText("Role", { selector: "#staff-role" }) as HTMLSelectElement;
    expect(select.value).toBe("kasir");
    expect(options(select)).toEqual(["Owner", "Kasir"]);
    fireEvent.change(select, { target: { value: "owner" } });
    const email = screen.getByLabelText("Tambah staf (email akun)") as HTMLInputElement;
    fireEvent.change(email, { target: { value: "budi@test.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Akun tidak ditemukan.");
    expect(email.value).toBe("budi@test.com");
    expect(m.refresh).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(await screen.findByText("budi@test.com ditambahkan sebagai staf.")).toBeTruthy();
    expect(m.add).toHaveBeenLastCalledWith("budi@test.com", "owner");
    expect(email.value).toBe("");
    expect(m.refresh).toHaveBeenCalled();
  });

  it("changes a role", async () => {
    m.change.mockResolvedValue(ok);
    render(<StaffPanel members={members} roles={roles} meId="u1" meIsOwner />);
    fireEvent.change(screen.getByLabelText("Role Rina"), { target: { value: "owner" } });
    expect(await screen.findByText("Role Rina diubah.")).toBeTruthy();
    expect(m.change).toHaveBeenCalledWith("u2", "owner");
  });

  it("asks before removing access", async () => {
    m.remove.mockResolvedValueOnce(fail("Tidak bisa.")).mockResolvedValueOnce(ok);
    render(<StaffPanel members={members} roles={roles} meId="u1" meIsOwner />);
    fireEvent.click(screen.getAllByRole("button", { name: "Cabut akses" })[1]);
    let confirm = screen.getByRole("group", { name: "Konfirmasi cabut akses Rina" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("group", { name: "Konfirmasi cabut akses Rina" })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Cabut akses" })[1]);
    confirm = screen.getByRole("group", { name: "Konfirmasi cabut akses Rina" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Ya, cabut" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Tidak bisa.");
    fireEvent.click(within(confirm).getByRole("button", { name: "Ya, cabut" }));
    expect(await screen.findByText("Akses Rina dicabut.")).toBeTruthy();
    expect(m.remove).toHaveBeenCalledWith("u2");
    expect(screen.queryByRole("group", { name: "Konfirmasi cabut akses Rina" })).toBeNull();
  });

  it("handles having no roles", () => {
    render(<StaffPanel members={[]} roles={[]} meId="u1" meIsOwner={false} />);
    expect((screen.getByLabelText("Role", { selector: "#staff-role" }) as HTMLSelectElement).value).toBe("");
  });

  it("falls back to the Owner role when it is the only one", () => {
    render(<StaffPanel members={[]} roles={[roles[0]]} meId="u1" meIsOwner />);
    expect((screen.getByLabelText("Role", { selector: "#staff-role" }) as HTMLSelectElement).value).toBe("owner");
  });
});

describe("RolesPanel", () => {
  it("lists roles with their permissions", () => {
    render(<RolesPanel roles={roles} />);
    expect(screen.getByRole("heading", { name: "Role (2)" })).toBeTruthy();
    expect(screen.getByText("Selalu punya semua izin")).toBeTruthy();
    expect(screen.getByText("Tanpa deskripsi · 1 staf")).toBeTruthy();
    expect(screen.getByText("Jaga toko · 1 staf")).toBeTruthy();
    expect(screen.getByText("Lihat pesanan · Atur staf dan role")).toBeTruthy();
  });

  it("creates a role", async () => {
    m.create.mockResolvedValueOnce(fail("Nama sudah dipakai.")).mockResolvedValueOnce(ok);
    render(<RolesPanel roles={roles} />);
    fireEvent.click(screen.getByRole("button", { name: "Buat role baru" }));
    expect(screen.queryByRole("button", { name: "Buat role baru" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat role baru" }));
    fireEvent.change(screen.getByLabelText("Nama role"), { target: { value: "Gudang" } });
    fireEvent.change(screen.getByLabelText("Deskripsi"), { target: { value: "Stok" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Atur ukuran dan stok" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Atur staf dan role" }));
    expect(screen.getByText(/tetap tidak bisa memberi atau mencabut role Owner/)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Atur staf dan role" }));
    expect(screen.queryByText(/tetap tidak bisa memberi/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Buat role" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Nama sudah dipakai.");
    fireEvent.click(screen.getByRole("button", { name: "Buat role" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Buat role baru" })).toBeTruthy());
    expect(m.create).toHaveBeenLastCalledWith({ name: "Gudang", description: "Stok", permissions: ["products.stock"] });
    expect(m.refresh).toHaveBeenCalled();
  });

  it("edits a role", async () => {
    m.update.mockResolvedValue(ok);
    render(<RolesPanel roles={roles} />);
    fireEvent.click(screen.getByRole("button", { name: "Ubah" }));
    const name = screen.getByLabelText("Nama role") as HTMLInputElement;
    expect(name.value).toBe("Kasir");
    expect((screen.getByRole("checkbox", { name: "Lihat pesanan" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.change(name, { target: { value: "Kasir Senior" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan role" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Ubah" })).toBeTruthy());
    expect(m.update).toHaveBeenCalledWith("kasir", { name: "Kasir Senior", description: "Jaga toko", permissions: ["orders.view", "staff.manage"] });
  });

  it("asks before deleting a role", async () => {
    m.del.mockResolvedValue(fail("Role masih dipakai."));
    render(<RolesPanel roles={roles} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    fireEvent.click(screen.getByRole("button", { name: "Ya, hapus" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Role masih dipakai.");
    expect(m.del).toHaveBeenCalledWith("kasir");
  });
});
