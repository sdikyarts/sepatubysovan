import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DetailForm } from "./detail-form";

const initial = { name: "MRCX3FD", brand: "New Balance", gender: "Men", price: 1789000, oldPrice: 3399000, details: [["Warna", "Black"], ["Bahan", "Mesh"]] as [string, string][] };

describe("DetailForm", () => {
  it("submits cleaned prices and edited spec rows", async () => {
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(<DetailForm initial={initial} submitLabel="Simpan detail" onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Nama produk"), { target: { value: "Baru" } });
    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: "Nike" } });
    fireEvent.change(screen.getByLabelText("Gender"), { target: { value: "Women" } });
    fireEvent.change(screen.getByLabelText("Harga jual (IDR)"), { target: { value: "1.500.000" } });
    fireEvent.change(screen.getByLabelText("Harga coret (IDR)"), { target: { value: "2.000.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Hapus baris 1" }));
    fireEvent.change(screen.getByLabelText("Isi baris 1"), { target: { value: "Kulit" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah baris" }));
    fireEvent.change(screen.getByLabelText("Label baris 2"), { target: { value: "Sol" } });
    fireEvent.change(screen.getByLabelText("Isi baris 2"), { target: { value: "Karet" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan detail" }));
    expect((await screen.findByText("Tersimpan.")).tagName).toBe("OUTPUT");
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Baru", brand: "Nike", gender: "Women", price: "1500000", oldPrice: "2000000",
      details: [["Bahan", "Kulit"], ["Sol", "Karet"]],
    });
  });

  it("shows the error returned by the save and the busy label meanwhile", async () => {
    let finish!: (v: string) => void;
    const onSubmit = vi.fn(() => new Promise<string | null>((r) => (finish = r)));
    render(<DetailForm initial={{}} submitLabel="Buat produk" onSubmit={onSubmit} />);
    expect((screen.getByLabelText("Gender") as HTMLSelectElement).value).toBe("Men");
    expect((screen.getByLabelText("Harga jual (IDR)") as HTMLInputElement).value).toBe("");
    fireEvent.submit(screen.getByRole("button", { name: "Buat produk" }).closest("form")!);
    expect(screen.getByRole("button", { name: "Menyimpan..." })).toBeTruthy();
    finish("Nama sudah dipakai.");
    expect((await screen.findByRole("alert")).textContent).toBe("Nama sudah dipakai.");
  });

  it("locks the fields when disabled", () => {
    render(<DetailForm initial={initial} submitLabel="Simpan" disabled onSubmit={vi.fn()} />);
    expect((screen.getByLabelText("Nama produk") as HTMLInputElement).matches(":disabled")).toBe(true);
  });
});
