import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ push: vi.fn(), create: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: m.push }) }));
vi.mock("../actions", () => ({ createProductAction: m.create }));

import { NewProductForm } from "./form";

const initial = { name: "Gel Kayano", brand: "ASICS", gender: "Women", price: 1_000_000, oldPrice: 2_000_000, details: [["Warna", "Mint"]] as [string, string][] };
const save = () => fireEvent.click(screen.getByRole("button", { name: "Simpan dan lanjut ke foto" }));

beforeEach(() => vi.clearAllMocks());

it("starts with the copied details, saves the changes and opens the new product", async () => {
  m.create.mockResolvedValue({ ok: true, data: "gel-kayano-pink" });
  render(<NewProductForm initial={initial} copiedFrom="gel-kayano" />);
  fireEvent.change(screen.getByLabelText("Nama produk"), { target: { value: "Gel Kayano Pink" } });
  save();
  await waitFor(() => expect(m.push).toHaveBeenCalledWith("/admin/produk/gel-kayano-pink"));
  expect(m.create).toHaveBeenCalledWith(
    { name: "Gel Kayano Pink", brand: "ASICS", gender: "Women", price: "1000000", oldPrice: "2000000", details: [["Warna", "Mint"]] }, "gel-kayano");
});

it("shows the error and stays on the form", async () => {
  m.create.mockResolvedValue({ ok: false, error: "Harga coret salah." });
  render(<NewProductForm initial={initial} />);
  save();
  expect((await screen.findByRole("alert")).textContent).toBe("Harga coret salah.");
  expect(m.push).not.toHaveBeenCalled();
});
