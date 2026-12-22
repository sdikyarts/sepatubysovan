import Link from "next/link";
import { Suspense } from "react";
import { getCustomer } from "@/lib/admin-customers";
import { can } from "@/lib/permissions";
import { formatIdr } from "@/lib/products";
import { getStaffSession } from "@/lib/staff";
import { SHIPPING_LABEL, formatDate, formatDateTime, statusTone } from "../../pesanan/format";
import styles from "../../admin.module.css";

// params are read inside <Suspense> so every customer link shares one instant navigation shell.
export default function AdminCustomerPage({ params }: PageProps<"/admin/customer/[id]">) {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat customer...</p>}>
      <CustomerDetail params={params} />
    </Suspense>
  );
}

async function CustomerDetail({ params }: Readonly<{ params: PageProps<"/admin/customer/[id]">["params"] }>) {
  const [{ id }, staff] = await Promise.all([params, getStaffSession()]);
  const back = <Link href="/admin/customer" className={styles.back}>Kembali ke daftar customer</Link>;
  if (!staff || !can(staff.access, "customers.view")) return <p className={styles.state}>Role Anda tidak bisa melihat data customer.</p>;
  const data = await getCustomer(id);
  if (!data) return <div className={styles.state}>{back}<p>Customer tidak ditemukan.</p></div>;

  const { customer, orders, lastAddress } = data;
  const linkOrders = can(staff.access, "orders.view");
  return (
    <div className={styles.stack}>
      {back}
      <div className={styles.headline}>
        <h1>{customer.name}</h1>
        {customer.staffRole && <span className={styles.status} data-tone="moving">Staf: {customer.staffRole}</span>}
      </div>

      <div className={styles.detail}>
        <section className={styles.panel} aria-labelledby="pesanan">
          <h2 id="pesanan">Pesanan ({orders.length})</h2>
          {!orders.length ? (
            <p className={styles.hint}>Customer ini belum pernah memesan.</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">No. Pesanan</th>
                  <th scope="col">Tanggal</th>
                  <th scope="col">Pengiriman</th>
                  <th scope="col" className={styles.number}>Total</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{linkOrders ? <Link href={`/admin/pesanan/${o.id}`} className={styles.tableLink}>{o.id}</Link> : o.id}</td>
                    <td>{formatDateTime(o.createdAt)}</td>
                    <td>{SHIPPING_LABEL[o.shipping]}</td>
                    <td className={styles.number}>IDR {formatIdr(o.total)}</td>
                    <td><span className={styles.status} data-tone={statusTone(o.status)}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <aside className={styles.stack}>
          <section className={styles.panel} aria-labelledby="akun">
            <h2 id="akun">Akun</h2>
            <dl className={styles.facts}>
              <dt>Email</dt><dd>{customer.email}</dd>
              <dt>Telepon</dt><dd>{customer.phone ?? "-"}</dd>
              <dt>Terdaftar</dt><dd>{formatDate(customer.createdAt)}</dd>
              <dt>Pesanan</dt><dd>{customer.orderCount}</dd>
              <dt>Total belanja</dt><dd>{customer.totalSpent ? `IDR ${formatIdr(customer.totalSpent)}` : "-"}</dd>
            </dl>
            <p className={styles.hint}>Total belanja tidak menghitung pesanan yang dibatalkan.</p>
          </section>
          <section className={styles.panel} aria-labelledby="alamat">
            <h2 id="alamat">Alamat Terakhir</h2>
            {lastAddress ? (
              <p>{lastAddress.street}, {lastAddress.district}, {lastAddress.city}, {lastAddress.province} {lastAddress.postalCode}</p>
            ) : (
              <p className={styles.hint}>Belum ada alamat. Alamat tersimpan dari pesanan yang dikirim kurir.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
