"use client";

import { useState } from "react";
import type { ProductDetailsInput } from "@/lib/admin-products";
import styles from "../admin.module.css";

// Shared by "Tambah Produk" and the editor's Detail panel.
export function DetailForm({
  initial,
  submitLabel,
  disabled = false,
  onSubmit,
}: Readonly<{
  initial: ProductDetailsInput;
  submitLabel: string;
  disabled?: boolean;
  onSubmit: (input: ProductDetailsInput) => Promise<string | null>; // returns an error message or null
}>) {
  const [values, setValues] = useState({
    name: initial.name ?? "",
    brand: initial.brand ?? "",
    gender: initial.gender ?? "Men",
    price: String(initial.price ?? ""),
    oldPrice: String(initial.oldPrice ?? ""),
  });
  const [details, setDetails] = useState<[string, string][]>(initial.details ?? []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));

  return (
    <form
      className={styles.form}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage(null);
        const error = await onSubmit({ ...values, price: values.price.replace(/\D/g, ""), oldPrice: values.oldPrice.replace(/\D/g, ""), details });
        setBusy(false);
        setMessage(error ? { kind: "error", text: error } : { kind: "success", text: "Tersimpan." });
      }}
    >
      <fieldset disabled={disabled || busy} className={`${styles.form} ${styles.fieldset}`}>
        <div className={styles.field}>
          <label htmlFor="name">Nama produk</label>
          <input id="name" value={values.name} maxLength={80} required onChange={set("name")} />
        </div>
        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label htmlFor="brand">Brand</label>
            <input id="brand" value={values.brand} maxLength={40} required onChange={set("brand")} />
          </div>
          <div className={styles.field}>
            <label htmlFor="gender">Gender</label>
            <select id="gender" value={values.gender} onChange={set("gender")}>
              <option>Men</option>
              <option>Women</option>
              <option>Unisex</option>
            </select>
          </div>
        </div>
        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label htmlFor="price">Harga jual (IDR)</label>
            <input id="price" inputMode="numeric" value={values.price} required onChange={set("price")} />
          </div>
          <div className={styles.field}>
            <label htmlFor="oldPrice">Harga coret (IDR)</label>
            <input id="oldPrice" inputMode="numeric" value={values.oldPrice} required onChange={set("oldPrice")} />
          </div>
        </div>

        <div className={styles.field}>
          <span id="specs-label" className={styles.labelText}>Detail Barang</span>
          <span className={styles.hint}>Tampil di halaman produk. Apit kata dengan _garis bawah_ untuk huruf miring.</span>
        </div>
        <fieldset className={styles.form} aria-labelledby="specs-label">
          {details.map(([label, value], i) => (
            <div key={i} className={styles.specRow}>
              <input aria-label={`Label baris ${i + 1}`} value={label} maxLength={60} placeholder="Label, contoh: Warna"
                onChange={(e) => setDetails((d) => d.map((row, j) => (j === i ? [e.target.value, row[1]] : row)))} />
              <input aria-label={`Isi baris ${i + 1}`} value={value} maxLength={200} placeholder="Isi, contoh: Black, Gold"
                onChange={(e) => setDetails((d) => d.map((row, j) => (j === i ? [row[0], e.target.value] : row)))} />
              <button type="button" className={styles.iconButton} aria-label={`Hapus baris ${i + 1}`}
                onClick={() => setDetails((d) => d.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className={`${styles.buttonSecondary} ${styles.alignStart}`}
            onClick={() => setDetails((d) => [...d, ["", ""]])}>
            Tambah baris
          </button>
        </fieldset>

        <button type="submit" className={`${styles.button} ${styles.alignStart}`}>
          {busy ? "Menyimpan..." : submitLabel}
        </button>
      </fieldset>
      {message && (message.kind === "error" ? <p className={styles.error} role="alert">{message.text}</p> : <output className={styles.success}>{message.text}</output>)}
    </form>
  );
}
