import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ leave: vi.fn(), signIn: vi.fn(), signUp: vi.fn(), fromCheckout: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/client", () => ({
  authClient: { signIn: { email: m.signIn }, signUp: { email: m.signUp }, useSession: () => ({ data: null }) },
}));

vi.mock("@/lib/after-auth", () => ({
  openAfterAuth: m.leave, cameFromCheckout: m.fromCheckout, useCheckoutQuery: () => (m.fromCheckout() ? "?lanjut=checkout" : ""),
}));

import LoginPage from "../login/page";
import RegisterPage from "../register/page";

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false })));
});
afterEach(() => vi.unstubAllGlobals());

it("login validates, clears the error on typing, then signs in", async () => {
  m.signIn.mockResolvedValue({ error: null });
  render(<LoginPage />);
  submit("Login");
  expect(screen.getByRole("alert").textContent).toBe("Masukkan email yang valid.");
  type("Email", "ani@test.com");
  expect(screen.queryByRole("alert")).toBeNull();
  type("Password", "rahasia1");
  fireEvent.click(screen.getByLabelText("Ingat saya"));
  submit("Login");
  await waitFor(() => expect(m.leave).toHaveBeenCalledWith("/"));
  expect(m.signIn).toHaveBeenCalledWith({ email: "ani@test.com", password: "rahasia1", rememberMe: true });
});

it("login sends staff to the admin area", async () => {
  m.signIn.mockResolvedValue({ error: null });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true })));
  render(<LoginPage />);
  type("Email", "rina@test.com");
  type("Password", "rahasia1");
  submit("Login");
  await waitFor(() => expect(m.leave).toHaveBeenCalledWith("/admin"));
});

it("login brings a customer from checkout back to checkout, and Daftar keeps that", async () => {
  m.fromCheckout.mockReturnValue(true);
  m.signIn.mockResolvedValue({ error: null });
  render(<LoginPage />);
  expect(screen.getByRole("link", { name: "Daftar sekarang" }).getAttribute("href")).toBe("/register?lanjut=checkout");
  type("Email", "ani@test.com");
  type("Password", "rahasia1");
  submit("Login");
  await waitFor(() => expect(m.leave).toHaveBeenCalledWith("/cart/checkout/detail"));
});

it("login reports a wrong password", async () => {
  m.signIn.mockRejectedValue(Object.assign(new Error("auth"), { error: { status: 401 } }));
  render(<LoginPage />);
  type("Email", "ani@test.com");
  type("Password", "salah");
  submit("Login");
  expect((await screen.findByRole("alert")).textContent).toBe("Email atau password salah.");
  expect(m.leave).not.toHaveBeenCalled();
});

it("register needs the terms, then creates the account and saves the phone", async () => {
  m.signUp.mockResolvedValue({ error: null });
  render(<RegisterPage />);
  type("Nama Lengkap", "Ani");
  type("Email", "ani@test.com");
  type("Nomor Telepon/WhatsApp", "0812-3456-789");
  type("Password", "rahasia1");
  type("Konfirmasi Password", "rahasia1");
  submit("Daftar");
  expect(screen.getByRole("alert").textContent).toContain("Syarat & Ketentuan");
  fireEvent.click(screen.getByLabelText(/Saya setuju/));
  submit("Daftar");
  await waitFor(() => expect(m.leave).toHaveBeenCalledWith("/"));
  expect(m.signUp).toHaveBeenCalledWith({ name: "Ani", email: "ani@test.com", password: "rahasia1" });
  expect(fetch).toHaveBeenCalledWith("/api/profile", expect.objectContaining({ method: "PUT" }));
});

it("register says when the email is taken, and lets the customer try again", async () => {
  m.signUp.mockRejectedValue(Object.assign(new Error("auth"), { error: { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", status: 422 } }));
  render(<RegisterPage />);
  type("Nama Lengkap", "Ani");
  type("Email", "ani@test.com");
  type("Nomor Telepon/WhatsApp", "08123456789");
  type("Password", "rahasia1");
  type("Konfirmasi Password", "rahasia1");
  fireEvent.click(screen.getByLabelText(/Saya setuju/));
  submit("Daftar");
  expect((await screen.findByRole("alert")).textContent).toContain("Email sudah terdaftar");
  expect((screen.getByRole("button", { name: "Daftar" }) as HTMLButtonElement).disabled).toBe(false);
});
