"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AdminProduct } from "@/lib/admin-products";
import { formatIdr } from "@/lib/products";
import { moveAction, setVisibleAction } from "./actions";
import styles from "../admin.module.css";

export function ProductTable({ products, canReorder, canToggle }: Readonly<{ products: AdminProduct[]; canReorder: boolean; canToggle: boolean }>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError("");
      const result = await fn();
      if (!result.ok) setError(result.error ?? "Perubahan gagal disimpan.");
      router.refresh();
    });

  if (!products.length) {
    return <p className={styles.state}>Belum ada produk. Tambahkan produk pertama dengan tombol Tambah Produk.</p>;
  }

  return (
    <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <table className={styles.table} aria-busy={pending}>
        <thead>
          <tr>
            <th scope="col">Foto</th>
            <th scope="col">Produk</th>
            <th scope="col">Gender</th>
            <th scope="col" className={styles.number}>Harga</th>
            <th scope="col">Ukuran</th>
            <th scope="col">Tampil di toko</th>
            {canReorder && <th scope="col">Urutan</th>}
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => (
            <tr key={p.id}>
              <td>
                <div className={styles.thumb}>
                  {p.image ? <Image src={p.image} alt="" fill sizes="48px" /> : <span className={styles.noPhoto}>Belum ada foto</span>}
                </div>
              </td>
              <td>
                <Link href={`/admin/produk/${p.id}`} className={styles.tableLink}>{p.name}</Link>
                <span className={styles.sub}>{p.brand}</span>
              </td>
              <td>{p.gender}</td>
              <td className={styles.number}>
                IDR {formatIdr(p.price)}
                <span className={styles.sub}><del>IDR {formatIdr(p.oldPrice)}</del></span>
              </td>
              <td>
                {p.sizes.join(", ")}
                {p.soldOut?.length ? <span className={styles.sub}>Habis: {p.soldOut.join(", ")}</span> : null}
              </td>
              <td>
                <button
                  type="button"
                  className={styles.switch}
                  aria-pressed={p.visible}
                  aria-label={`Tampilkan ${p.name} di toko`}
                  disabled={!canToggle || pending}
                  onClick={() => act(() => setVisibleAction(p.id, !p.visible))}
                >
                  {p.visible ? "Tampil" : "Tersembunyi"}
                </button>
              </td>
              {canReorder && (
                <td>
                  <div className={styles.rowActions}>
                    <button type="button" className={styles.iconButton} aria-label={`Naikkan ${p.name}`} disabled={i === 0 || pending}
                      onClick={() => act(() => moveAction(p.id, "up"))}>↑</button>
                    <button type="button" className={styles.iconButton} aria-label={`Turunkan ${p.name}`} disabled={i === products.length - 1 || pending}
                      onClick={() => act(() => moveAction(p.id, "down"))}>↓</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
