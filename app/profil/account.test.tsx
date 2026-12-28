import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ useSession: vi.fn(), signOut: vi.fn(), open: vi.fn() }));
vi.mock("@/lib/after-auth", () => ({ openAfterAuth: m.open }));
vi.mock("@/lib/auth/client", () => ({ authClient: { useSession: m.useSession, signOut: m.signOut } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/profil",
  useSearchParams: () => new URLSearchParams(),
}));

import { AdminLink, ContactDetails, Greeting, SignOutButton } from "./account";

const signedIn = { data: { user: { id: "u1", name: "Sovan", email: "s@x.id" } }, isPending: false };
const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) });

beforeEach(() => m.useSession.mockReturnValue(signedIn));
afterEach(() => vi.unstubAllGlobals());

describe("account", () => {
  it("greets the signed-in user and shows contact details with phone", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json({ phone: "0812" })));
    render(<><Greeting /><ContactDetails /></>);
    expect(screen.getByText("Halo, Sovan! Kelola data akun dan alamat Anda di sini.")).toBeTruthy();
    expect(screen.getByText("s@x.id")).toBeTruthy();
    expect(await screen.findByText("0812")).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith("/api/profile");
  });

  it("shows dashes without a session and does not fetch", () => {
    m.useSession.mockReturnValue({ data: null, isPending: false });
    vi.stubGlobal("fetch", vi.fn());
    render(<><Greeting /><ContactDetails /><AdminLink /></>);
    expect(screen.getByText("Halo! Kelola data akun dan alamat Anda di sini.")).toBeTruthy();
    expect(screen.getAllByText("-")).toHaveLength(3);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("phone falls back to a dash on error responses and network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json({}, false)));
    const { unmount } = render(<ContactDetails />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByText("-")).toBeTruthy();
    unmount();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    render(<ContactDetails />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByText("-")).toBeTruthy();
  });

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
