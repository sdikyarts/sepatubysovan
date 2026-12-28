"use client";

import { useEffect } from "react";
import styles from "./admin.module.css";

// A page inside the admin failed, e.g. the database didn't answer. The sidebar stays usable.
// If the admin layout itself fails, app/error.tsx shows instead.
export default function AdminError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className={styles.state} role="alert">
      <h1 className={styles.errorTitle}>Halaman gagal dimuat</h1>
      <p>Data tidak bisa diambil dari server. Coba lagi, atau buka halaman lain dari menu.</p>
      <button type="button" className={styles.button} onClick={() => retry()}>Coba lagi</button>
    </div>
  );
}
