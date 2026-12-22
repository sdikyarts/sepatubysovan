"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createProductAction } from "../actions";
import { DetailForm } from "../detail-form";
import styles from "../../admin.module.css";

export default function NewProductPage() {
  const router = useRouter();
  return (
    <div className={styles.stack}>
      <Link href="/admin/produk" className={styles.back}>Kembali ke daftar produk</Link>
      <header className={styles.header}>
        <h1>Tambah Produk</h1>
        <p>Produk baru disimpan tersembunyi. Tambahkan foto dan atur ukuran, lalu tampilkan di toko.</p>
      </header>
      <section className={styles.panel}>
        <DetailForm
          initial={{ details: [] }}
          submitLabel="Simpan dan lanjut ke foto"
          onSubmit={async (input) => {
            const result = await createProductAction(input);
            if (!result.ok) return result.error;
            router.push(`/admin/produk/${result.data}`);
            return null;
          }}
        />
      </section>
    </div>
  );
}
