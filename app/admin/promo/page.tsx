import Link from "next/link";
import { Suspense } from "react";
import { listPromos } from "@/lib/admin-promos";
import { can } from "@/lib/permissions";
import { jakartaToday } from "@/lib/promo";
import { getStaffSession } from "@/lib/staff";
import { PromoTable } from "./table";
import styles from "../admin.module.css";

export default function AdminPromosPage() {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat kode promo...</p>}>
      <AdminPromos />
    </Suspense>
  );
}

async function AdminPromos() {
  const staff = await getStaffSession();
  if (!staff || !can(staff.access, "promos.view")) return <p className={styles.state}>Role Anda tidak bisa melihat kode promo.</p>;
  const canManage = can(staff.access, "promos.manage");
  const promos = await listPromos();
  return (
    <>
      <div className={styles.headerRow}>
        <header className={styles.header}>
          <h1>Kode Promo</h1>
          <p>Customer memasukkan kode ini saat checkout. Potongan berlaku untuk harga barang, bukan ongkos kirim.</p>
        </header>
        {canManage && <Link href="/admin/promo/baru" className={styles.button}>Buat Kode Promo</Link>}
      </div>
      <PromoTable promos={promos} today={jakartaToday()} canManage={canManage} />
    </>
  );
}
