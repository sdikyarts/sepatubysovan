import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ request: vi.fn(), reset: vi.fn(), query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(m.query),
}));
vi.mock("@/lib/auth/client", () => ({
  authClient: { requestPasswordReset: m.request, resetPassword: m.reset, useSession: () => ({ data: null, isPending: false }) },
}));

import ForgotPasswordPage from "../lupa-password/page";
import { ResetPasswordForm } from "../reset-password/form";

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  m.query = "token=t1";
});

describe("Lupa Password", () => {
  it("asks for a link to our own reset page, without saying whether the account exists", async () => {
    m.request.mockResolvedValue({ error: null });
    render(<ForgotPasswordPage />);
    type("Email", "bukan-email");
    submit("Kirim Tautan");
    expect(screen.getByRole("alert").textContent).toBe("Masukkan email yang valid.");
    type("Email", " ani@test.com ");
    submit("Kirim Tautan");
    expect(await screen.findByText(/Jika ani@test.com terdaftar/)).toBeTruthy();
    expect(m.request).toHaveBeenCalledWith({ email: "ani@test.com", redirectTo: `${window.location.origin}/reset-password` });
    expect(screen.queryByLabelText("Email")).toBeNull();
  });

  it.each([[429, "Terlalu banyak permintaan"], [500, "gagal dikirim"]])("explains error %i", async (status, message) => {
    m.request.mockRejectedValue(Object.assign(new Error("auth"), { error: { status } }));
    render(<ForgotPasswordPage />);
    type("Email", "ani@test.com");
    submit("Kirim Tautan");
    expect((await screen.findByRole("alert")).textContent).toContain(message);
  });
});

describe("Password Baru", () => {
  const save = (password: string, confirm = password) => {
    type("Password Baru", password);
    type("Konfirmasi Password Baru", confirm);
    submit("Simpan Password");
  };

  it("checks the password, then saves it with the link's token", async () => {
    m.reset.mockResolvedValue({ error: null });
    render(<ResetPasswordForm />);
    save("pendek1");
    expect(screen.getByRole("alert").textContent).toContain("minimal 8 karakter");
    save("rahasia1", "rahasia2");
    expect(screen.getByRole("alert").textContent).toContain("tidak sama");
    expect(m.reset).not.toHaveBeenCalled();
    save("rahasia1");
    expect(await screen.findByText(/Password baru tersimpan/)).toBeTruthy();
    expect(m.reset).toHaveBeenCalledWith({ newPassword: "rahasia1", token: "t1" });
  });

  it.each(["", "error=INVALID_TOKEN"])("offers a new link when opened with '%s'", (query) => {
    m.query = query;
    render(<ResetPasswordForm />);
    expect(screen.getByRole("link", { name: "Minta Tautan Baru" }).getAttribute("href")).toBe("/lupa-password");
    expect(screen.queryByRole("button", { name: "Simpan Password" })).toBeNull();
  });

  it("does the same when the link expires meanwhile, but keeps the form for other errors", async () => {
    m.reset.mockRejectedValueOnce(Object.assign(new Error("auth"), { error: { status: 500 } })).mockRejectedValueOnce(Object.assign(new Error("auth"), { error: { code: "INVALID_TOKEN" } }));
    render(<ResetPasswordForm />);
    save("rahasia1");
    expect((await screen.findByRole("alert")).textContent).toContain("gagal disimpan");
    save("rahasia1");
    await waitFor(() => expect(screen.getByRole("link", { name: "Minta Tautan Baru" })).toBeTruthy());
  });
});
