import Link from "next/link";
import { Suspense } from "react";
import { getAdminProduct } from "@/lib/admin-products";
import { can } from "@/lib/permissions";
import { getStaffSession } from "@/lib/staff";
import { NewProductForm } from "./form";
import styles from "../../admin.module.css";

// "Duplikat produk" opens this page with ?dari=<product id>: the form starts with that product's details.
export default function NewProductPage({ searchParams }: PageProps<"/admin/produk/baru">) {
  return (
    <div className={styles.stack}>
      <Link href="/admin/produk" className={styles.back}>Kembali ke daftar produk</Link>
      <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat formulir...</p>}>
        <NewProduct searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewProduct({ searchParams }: Readonly<{ searchParams: PageProps<"/admin/produk/baru">["searchParams"] }>) {
  const [{ dari }, staff] = await Promise.all([searchParams, getStaffSession()]);
  if (!staff || !can(staff.access, "products.edit")) return <p className={styles.state}>Role Anda tidak bisa menambah produk.</p>;
  const source = typeof dari === "string" ? await getAdminProduct(dari) : null;

  return (
    <>
      <header className={styles.header}>
        <h1>{source ? "Duplikat Produk" : "Tambah Produk"}</h1>
        <p>
          {source
            ? `Detail dan ukuran disalin dari ${source.name}. Ubah yang berbeda, lalu tambahkan foto. Produk baru disimpan tersembunyi.`
            : "Produk baru disimpan tersembunyi. Tambahkan foto dan atur ukuran, lalu tampilkan di toko."}
        </p>
      </header>
      <section className={styles.panel}>
        <NewProductForm
          key={source?.id ?? "baru"}
          copiedFrom={source?.id}
          initial={source
            ? { name: source.name, brand: source.brand, gender: source.gender, price: source.price, oldPrice: source.oldPrice, details: source.details ?? [] }
            : { details: [] }}
        />
      </section>
    </>
  );
}
