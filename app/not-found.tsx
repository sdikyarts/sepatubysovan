import type { Metadata } from "next";
import Link from "next/link";
import { CartShell, PageTitle } from "./cart/components";
import styles from "./cart/cart.module.css";

export const metadata: Metadata = { title: "Halaman tidak ditemukan · sepatubysovan" };

export default function NotFound() {
  return (
    <CartShell crumbs={[{ label: "Home", href: "/" }, { label: "Halaman tidak ditemukan" }]}>
      <section className={styles.left}>
        <PageTitle title="Halaman tidak ditemukan" subtitle="Alamatnya salah, atau sepatunya sudah tidak dijual." />
        <div className={styles.actionStack}>
          <Link href="/produk" className={styles.primaryButton}>Lihat Semua Produk</Link>
          <Link href="/" className={styles.secondaryButton}>Kembali ke Home</Link>
        </div>
      </section>
    </CartShell>
  );
}
