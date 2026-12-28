import Link from "next/link";
import { Suspense } from "react";
import { can } from "@/lib/permissions";
import { jakartaToday } from "@/lib/promo";
import { getStaffSession } from "@/lib/staff";
import { NewPromo } from "../editor";
import styles from "../../admin.module.css";

export default function NewPromoPage() {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat formulir...</p>}>
      <NewPromoContent />
    </Suspense>
  );
}

async function NewPromoContent() {
  const staff = await getStaffSession();
  if (!staff || !can(staff.access, "promos.manage")) return <p className={styles.state}>Role Anda tidak bisa membuat kode promo.</p>;
  return (
    <div className={styles.stack}>
      <Link href="/admin/promo" className={styles.back}>Kembali ke daftar kode promo</Link>
      <header className={styles.header}>
        <h1>Buat Kode Promo</h1>
        <p>Kode langsung bisa dipakai customer mulai tanggal berlakunya.</p>
      </header>
      <NewPromo today={jakartaToday()} />
    </div>
  );
}
