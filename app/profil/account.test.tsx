import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ useSession: vi.fn(), signOut: vi.fn(), updateUser: vi.fn(), open: vi.fn() }));
vi.mock("@/lib/after-auth", () => ({ openAfterAuth: m.open }));
vi.mock("@/lib/auth/client", () => ({ authClient: { useSession: m.useSession, signOut: m.signOut, updateUser: m.updateUser } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/profil",
  useSearchParams: () => new URLSearchParams(),
}));

import { AdminLink, Greeting, ProfileSections, SignOutButton } from "./account";

const signedIn = { data: { user: { id: "u1", name: "Sovan", email: "s@x.id" } }, isPending: false };
const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) });

beforeEach(() => {
  vi.clearAllMocks();
  m.useSession.mockReturnValue(signedIn);
});
afterEach(() => vi.unstubAllGlobals());

const address = { street: "Jl. Mawar 1", province: "Jawa Tengah", city: "Semarang", district: "Tembalang", postalCode: "50275", note: "" };
/** GET answers with the profile; PUT with `put`. */
function serve(profile: object | null, put: () => Promise<unknown> = () => json({})) {
  vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => (init?.method === "PUT" ? put() : json(profile, profile !== null))));
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const puts = () => vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === "PUT").map(([, init]) => JSON.parse(String(init!.body)));

describe("ProfileSections", () => {
  it("shows the saved details", async () => {
    serve({ phone: "0812", address });
    render(<><Greeting /><ProfileSections /></>);
    expect(screen.getByText("Halo, Sovan! Kelola data akun dan alamat Anda di sini.")).toBeTruthy();
    expect(await screen.findByText("0812")).toBeTruthy();
    expect(screen.getByText("s@x.id")).toBeTruthy();
    expect(screen.getByText("Jl. Mawar 1")).toBeTruthy();
  });

  it("edits name and phone, and shows them without reloading", async () => {
    serve({ phone: "0812", address: null }, () => json({ phone: "08123456789" }));
    m.updateUser.mockResolvedValue({ error: null });
    render(<ProfileSections />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit Detail Kontak" }));
    type("Nama Customer", "Sovan B");
    type("Nomor Telepon/WhatsApp", "0812-3456-789");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("08123456789")).toBeTruthy();
    expect(puts()).toEqual([{ phone: "0812-3456-789" }]);
    expect(m.updateUser).toHaveBeenCalledWith({ name: "Sovan B" });
  });

  it("keeps the form open with the reason when saving fails", async () => {
    serve({ phone: "0812", address: null }, () => json({ error: "Nomor telepon tidak valid." }, false));
    render(<ProfileSections />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit Detail Kontak" }));
    type("Nama Customer", "Sovan B");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Nomor telepon tidak valid.");
    expect(m.updateUser).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByLabelText("Nama Customer")).toBeNull();
  });

  it("says so when only the name fails, or the connection drops", async () => {
    serve({ phone: "0812", address: null }, () => json({ phone: "0812" }));
    m.updateUser.mockRejectedValue(Object.assign(new Error("auth"), { error: { status: 500 } }));
    render(<ProfileSections />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit Detail Kontak" }));
    type("Nama Customer", "Lain");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect((await screen.findByRole("alert")).textContent).toContain("nama gagal diubah");
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Koneksi terputus"));
  });

  it("adds a first address", async () => {
    serve({ phone: null, address: null }, () => json({ address }));
    render(<ProfileSections />);
    expect(await screen.findByText(/Belum ada alamat/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit Alamat Pengiriman" }));
    type("Alamat Lengkap", "Jl. Mawar 1");
    type("Provinsi", "Jawa Tengah");
    type("Kota/Kabupaten", "Semarang");
    type("Kecamatan", "Tembalang");
    type("Kode Pos", "50275");
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("Tembalang")).toBeTruthy();
    expect(puts()).toEqual([{ address }]);
  });

  it("offers a retry when the details don't load", async () => {
    serve(null);
    render(<ProfileSections />);
    expect(await screen.findByText("Nomor telepon dan alamat gagal dimuat.")).toBeTruthy();
    serve({ phone: "0812", address });
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("0812")).toBeTruthy();
  });

  it("waits for the session, and offers no editing while signed out", () => {
    m.useSession.mockReturnValue({ data: null, isPending: true });
    const { rerender } = render(<ProfileSections />);
    expect(screen.getByText("Memuat data akun...")).toBeTruthy();
    m.useSession.mockReturnValue({ data: null, isPending: false });
    rerender(<ProfileSections />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("account", () => {
  it("AdminLink shows only for staff", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json({})));
    render(<AdminLink />);
    expect((await screen.findByRole("link", { name: "Buka Area Admin" })).getAttribute("href")).toBe("/admin");
  });

  it("AdminLink stays hidden for customers and on failure", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json({}, false)));
    const { unmount } = render(<AdminLink />);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/admin/me"));
    expect(screen.queryByRole("link")).toBeNull();
    unmount();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("x"))));
    render(<AdminLink />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("signs out and goes to the homepage", async () => {
    m.signOut.mockResolvedValue(undefined);
    render(<SignOutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    await waitFor(() => expect(m.open).toHaveBeenCalledWith("/"));
    expect(m.signOut).toHaveBeenCalled();
  });
});
