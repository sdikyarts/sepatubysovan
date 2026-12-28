"use client";

import Link from "next/link";
import { useEffect } from "react";
import styles from "./error.module.css";

// Shown when a store page or the admin layout fails to load.
export default function PageError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className={styles.page}>
      <div role="alert">
        <h1>Halaman gagal dimuat</h1>
        <p>Data tidak bisa diambil dari server. Coba lagi, atau kembali beberapa menit lagi.</p>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => retry()}>Coba lagi</button>
        <Link href="/" className={styles.secondary}>Ke halaman utama</Link>
      </div>
    </main>
  );
}
