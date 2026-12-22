import Link from "next/link";
import { Suspense } from "react";
import { getOverview } from "@/lib/admin-overview";
import { PERMISSION_GROUPS, PERMISSIONS, can } from "@/lib/permissions";
import { formatIdr } from "@/lib/products";
import { getStaffSession } from "@/lib/staff";
import styles from "./admin.module.css";

// Admin home: who is signed in, the shop overview for roles with overview.view (real numbers
// only, counted live), and what the signed-in role allows.
export default function AdminHomePage() {
  return (
    <Suspense fallback={<p className={styles.muted}>Memuat...</p>}>
      <AdminHome />
    </Suspense>
  );
}

const idr = (n: number) => `IDR ${formatIdr(n)}`;

async function AdminHome() {
  const staff = await getStaffSession();
  if (!staff) return null; // the layout already shows the no-access page

  const { access } = staff;
  const groups = PERMISSION_GROUPS
    .map((group) => ({ ...group, permissions: group.permissions.filter((p) => access.permissions.includes(p)) }))
    .filter((group) => group.permissions.length);
  const overview = can(access, "overview.view") ? await getOverview() : null;
  const linkOrders = can(access, "orders.view");
  const linkProducts = can(access, "products.view");

  return (
    <>
      <header className={styles.header}>
        <h1>Halo, {staff.user.name}</h1>
        <p>Anda masuk sebagai {access.roleName}.</p>
      </header>

      {overview && (
        <div className={styles.overview}>
          <section className={styles.panel} aria-labelledby="tindakan">
            <h2 id="tindakan">Perlu Tindakan</h2>
            {overview.needsAction.dibayar + overview.needsAction.dikemas === 0 ? (
              <p className={styles.hint}>Tidak ada pesanan yang menunggu. Semua sudah diproses.</p>
            ) : (
              <ul className={styles.actionList}>
                {([["Dibayar", "Dibayar, belum dikemas", overview.needsAction.dibayar], ["Dikemas", "Dikemas, belum dikirim atau siap diambil", overview.needsAction.dikemas]] as const).map(
                  ([status, label, n]) => {
                    const content = <><span>{label}</span><span className={styles.actionCount} data-zero={n === 0}>{n}</span></>;
                    return (
                      <li key={status}>
                        {linkOrders ? <Link href={`/admin/pesanan?status=${encodeURIComponent(status)}`}>{content}</Link> : <span className={styles.headerRow}>{content}</span>}
                      </li>
                    );
                  },
                )}
              </ul>
            )}
          </section>

          <section className={styles.panel} aria-labelledby="penjualan">
            <h2 id="penjualan">Penjualan</h2>
            <dl className={styles.facts}>
              <dt>Hari ini</dt>
              <dd><span className={styles.figure}>{idr(overview.today.revenue)}</span><span className={styles.sub}>{overview.today.orders} pesanan</span></dd>
              <dt>Bulan ini</dt>
              <dd><span className={styles.figure}>{idr(overview.month.revenue)}</span><span className={styles.sub}>{overview.month.orders} pesanan</span></dd>
            </dl>
            <p className={styles.hint}>Waktu Jakarta (WIB). Pesanan yang dibatalkan tidak dihitung.</p>
          </section>

          <section className={`${styles.panel} ${styles.overviewWide}`} aria-labelledby="stok-ringkas">
            <h2 id="stok-ringkas">Stok dan Produk</h2>
            <dl className={styles.facts}>
              <dt>Ukuran habis</dt>
              <dd>
                {overview.soldOut.length ? (
                  <ul className={styles.timeline}>
                    {overview.soldOut.map((p) => (
                      <li key={p.id}>
                        {linkProducts ? <Link href={`/admin/produk/${p.id}`} className={styles.tableLink}>{p.name}</Link> : p.name}
                        <span className={styles.sub}>{p.allSoldOut ? "Semua ukuran habis" : `Ukuran ${p.sizes.join(", ")}`}</span>
                      </li>
                    ))}
                  </ul>
                ) : "Tidak ada ukuran yang habis."}
              </dd>
              <dt>Disembunyikan</dt>
              <dd>
                {overview.hidden.length ? (
                  <ul className={styles.timeline}>
                    {overview.hidden.map((p) => (
                      <li key={p.id}>
                        {linkProducts ? <Link href={`/admin/produk/${p.id}`} className={styles.tableLink}>{p.name}</Link> : p.name}
                        <span className={styles.sub}>{p.hasPhoto ? "Siap ditampilkan" : "Belum ada foto"}</span>
                      </li>
                    ))}
                  </ul>
                ) : "Semua produk tampil di toko."}
              </dd>
            </dl>
          </section>
        </div>
      )}

      <section className={styles.panel} aria-labelledby="akses">
        <h2 id="akses">Akses Anda</h2>
        <dl className={styles.permissionGroups}>
          {groups.map((group) => [
            <dt key={`${group.title}-t`}>{group.title}</dt>,
            <dd key={`${group.title}-d`}>
              <ul>
                {group.permissions.map((p) => <li key={p}>{PERMISSIONS[p]}</li>)}
              </ul>
            </dd>,
          ])}
        </dl>
      </section>
    </>
  );
}
