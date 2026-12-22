import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { countNeedsAction } from "@/lib/admin-orders";
import { can } from "@/lib/permissions";
import { getStaffSession } from "@/lib/staff";
import { AdminSidebar, AdminSignOut } from "./nav";
import styles from "./admin.module.css";

export const metadata: Metadata = { title: "Admin · sepatubysovan" };

// Every /admin page: signed-out visitors are sent to /login by proxy.ts; customers get a
// no-access page; staff get the sidebar with only the pages their role allows.
export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

function AdminLoading() {
  return (
    <main className={styles.message} aria-busy="true">
      <p>Memuat area admin...</p>
    </main>
  );
}

async function AdminShell({ children }: Readonly<{ children: ReactNode }>) {
  const staff = await getStaffSession();

  if (!staff) {
    return (
      <main className={styles.message}>
        <h1>Tidak ada akses</h1>
        <p>Akun ini bukan akun staf sepatubysovan. Jika Anda staf, minta Owner menambahkan akun Anda.</p>
        <div className={styles.accountActions}>
          <Link href="/" className={styles.button}>Kembali ke Toko</Link>
          <AdminSignOut />
        </div>
      </main>
    );
  }

  return (
    <div className={styles.shell}>
      <AdminSidebar
        user={staff.user}
        roleName={staff.access.roleName}
        permissions={staff.access.permissions}
        needsAction={can(staff.access, "orders.view") ? await countNeedsAction() : 0}
      />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
