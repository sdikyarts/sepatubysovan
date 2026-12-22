import Link from "next/link";
import { Suspense } from "react";
import { listAdminProducts } from "@/lib/admin-products";
import { can } from "@/lib/permissions";
import { getStaffSession } from "@/lib/staff";
import { ProductTable } from "./table";
import styles from "../admin.module.css";

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat produk...</p>}>
      <AdminProducts />
    </Suspense>
  );
}

async function AdminProducts() {
  const staff = await getStaffSession();
  if (!staff || !can(staff.access, "products.view")) {
    return <p className={styles.state}>Role Anda tidak bisa melihat produk.</p>;
  }
  const products = await listAdminProducts();
  return (
    <>
      <div className={styles.headerRow}>
        <header className={styles.header}>
          <h1>Produk</h1>
          <p>Urutan di sini sama dengan urutan di toko. Produk tersembunyi tidak tampil untuk customer.</p>
        </header>
        {can(staff.access, "products.edit") && <Link href="/admin/produk/baru" className={styles.button}>Tambah Produk</Link>}
      </div>
      <ProductTable
        products={products}
        canReorder={can(staff.access, "products.edit")}
        canToggle={can(staff.access, "products.visibility")}
      />
    </>
  );
}
