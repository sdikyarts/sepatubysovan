import Link from "next/link";
import { Suspense } from "react";
import { listCustomers } from "@/lib/admin-customers";
import { can } from "@/lib/permissions";
import { formatIdr } from "@/lib/products";
import { getStaffSession } from "@/lib/staff";
import { formatDate } from "../pesanan/format";
import styles from "../admin.module.css";

export default function AdminCustomersPage({ searchParams }: PageProps<"/admin/customer">) {
  return (
    <>
      <header className={styles.header}>
        <h1>Customer</h1>
        <p>Akun yang terdaftar, terbaru di atas. Data hanya bisa dilihat, tidak diubah.</p>
      </header>
      {/* The search reads the URL, so the list renders inside Suspense. */}
      <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat customer...</p>}>
        <CustomerList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CustomerList({ searchParams }: Readonly<{ searchParams: PageProps<"/admin/customer">["searchParams"] }>) {
  const [params, staff] = await Promise.all([searchParams, getStaffSession()]);
  if (!staff || !can(staff.access, "customers.view")) return <p className={styles.state}>Role Anda tidak bisa melihat data customer.</p>;
  const q = typeof params.q === "string" ? params.q : "";
  const { customers, total } = await listCustomers(q);

  return (
    <>
      <form className={styles.search} role="search" action="/admin/customer">
        <label htmlFor="customer-search" className={styles.searchLabel}>Cari customer</label>
        <input id="customer-search" name="q" type="search" defaultValue={q} placeholder="Nama, email, atau nomor telepon" />
        <button type="submit" className={styles.button}>Cari</button>
      </form>
      <p className={styles.hint}>{q ? `${customers.length} hasil untuk "${q}" dari ${total} akun.` : `${total} akun terdaftar.`}</p>

      {!customers.length ? (
        <div className={styles.state}>
          <p>{q ? `Tidak ada customer yang cocok dengan "${q}".` : "Belum ada akun terdaftar."}</p>
          {q && <Link href="/admin/customer" className={styles.buttonSecondary}>Tampilkan semua customer</Link>}
        </div>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Nama</th>
              <th scope="col">Telepon/WhatsApp</th>
              <th scope="col">Terdaftar</th>
              <th scope="col" className={styles.number}>Pesanan</th>
              <th scope="col" className={styles.number}>Total belanja</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/customer/${c.id}`} className={styles.tableLink}>{c.name}</Link>
                  <span className={styles.sub}>{c.email}{c.staffRole ? ` · Staf: ${c.staffRole}` : ""}</span>
                </td>
                <td>{c.phone ?? "-"}</td>
                <td>{formatDate(c.createdAt)}</td>
                <td className={styles.number}>{c.orderCount}</td>
                <td className={styles.number}>{c.totalSpent ? `IDR ${formatIdr(c.totalSpent)}` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
