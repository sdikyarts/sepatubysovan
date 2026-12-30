import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/lib/auth/client", () => ({ authClient: { useSession: m.session } }));
vi.mock("../components", () => ({
  CartShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

import { CheckoutGate } from "./gate";

const show = () => render(<CheckoutGate><p>Isi checkout</p></CheckoutGate>);
beforeEach(() => vi.clearAllMocks());

it("asks a signed-out visitor to log in or register, and brings them back to checkout", () => {
  m.session.mockReturnValue({ data: null, isPending: false });
  show();
  expect(screen.queryByText("Isi checkout")).toBeNull();
  expect(screen.getByRole("link", { name: "Login" }).getAttribute("href")).toBe("/login?lanjut=checkout");
  expect(screen.getByRole("link", { name: "Daftar akun baru" }).getAttribute("href")).toBe("/register?lanjut=checkout");
});

it("waits while the session is loading, then shows checkout to a customer", () => {
  m.session.mockReturnValue({ data: null, isPending: true });
  const view = show();
  expect(screen.getByText("Memuat checkout...")).toBeTruthy();
  view.unmount();
  m.session.mockReturnValue({ data: { user: { id: "u1" } }, isPending: false });
  show();
  expect(screen.getByText("Isi checkout")).toBeTruthy();
});
