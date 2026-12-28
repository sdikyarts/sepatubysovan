import { Suspense } from "react";
import { getPromo } from "@/lib/admin-promos";
import { can } from "@/lib/permissions";
import { jakartaToday } from "@/lib/promo";
import { getStaffSession } from "@/lib/staff";
import { PromoEditor } from "../editor";
import styles from "../../admin.module.css";

// params are read inside <Suspense> so every promo link shares one instant navigation shell.
export default function AdminPromoPage({ params }: PageProps<"/admin/promo/[code]">) {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat kode promo...</p>}>
      <AdminPromo params={params} />
    </Suspense>
  );
}

async function AdminPromo({ params }: Readonly<{ params: PageProps<"/admin/promo/[code]">["params"] }>) {
  const [{ code }, staff] = await Promise.all([params, getStaffSession()]);
  if (!staff || !can(staff.access, "promos.view")) return <p className={styles.state}>Role Anda tidak bisa melihat kode promo.</p>;
  const promo = await getPromo(code);
  if (!promo) return <p className={styles.state}>Kode promo {code} tidak ditemukan.</p>;
  return <PromoEditor promo={promo} today={jakartaToday()} canManage={can(staff.access, "promos.manage")} />;
}
