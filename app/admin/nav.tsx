"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { Permission } from "@/lib/permissions";
import styles from "./admin.module.css";

// Only pages that exist are listed, each with the permission that unlocks it. Later build
// steps add their pages here.
const PAGES: { href: string; label: string; permission?: Permission; count?: "needsAction" }[] = [
  { href: "/admin", label: "Beranda" },
  { href: "/admin/pesanan", label: "Pesanan", permission: "orders.view", count: "needsAction" },
  { href: "/admin/produk", label: "Produk", permission: "products.view" },
  { href: "/admin/promo", label: "Promo", permission: "promos.view" },
  { href: "/admin/customer",label: "Customer", permission: "customers.view" },
  { href: "/admin/staf", label: "Staf", permission: "staff.manage" },
];

/** `needsAction`: orders waiting for the shop (Dibayar + Dikemas), shown next to Pesanan. */
export function AdminNav({ permissions, needsAction = 0 }: Readonly<{ permissions: Permission[]; needsAction?: number }>) {
  const pathname = usePathname();
  return (
    <nav className={styles.nav} aria-label="Admin">
      {PAGES.filter((page) => !page.permission || permissions.includes(page.permission)).map((page) => {
        const current = page.href === "/admin" ? pathname === "/admin" : pathname.startsWith(page.href);
        return (
          <Link
            key={page.href}
            href={page.href}
            aria-current={current ? "page" : undefined}
            aria-label={page.count && needsAction ? `${page.label}, ${needsAction} perlu diproses` : undefined}
          >
            {page.label}
            {page.count && needsAction > 0 && <span className={styles.countPill} aria-hidden="true">{needsAction > 99 ? "99+" : needsAction}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className={styles.buttonSecondary}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      {pending ? "Keluar..." : "Keluar"}
    </button>
  );
}

/**
 * Sidebar on desktop, top bar on tablet, top bar + Menu panel on mobile (same patterns as the
 * storefront navbar). The Menu button only shows on mobile; Escape or navigating closes it.
 */
export function AdminSidebar({
  user,
  roleName,
  permissions,
  needsAction,
}: Readonly<{
  user: { name: string; email: string };
  roleName: string;
  permissions: Permission[];
  needsAction: number;
}>) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Navigating closes the menu, in the same render that shows the new page.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <aside className={styles.sidebar} data-open={open}>
      <div className={styles.sidebarTop}>
        <div className={styles.brand}>
          <Link href="/admin" aria-label="Beranda admin sepatubysovan">
            <Image src="/home/logo.svg" width={120} height={56} alt="" preload />
          </Link>
          <span>Admin</span>
        </div>
        <button type="button" className={styles.menuToggle} aria-label="Menu admin" aria-expanded={open} aria-controls="admin-menu"
          onClick={() => setOpen((o) => !o)}>
          <span className={styles.menuIcon} aria-hidden="true" />
          {needsAction > 0 && <span className={styles.countPill} aria-hidden="true">{needsAction > 99 ? "99+" : needsAction}</span>}
        </button>
      </div>
      <div id="admin-menu" className={styles.sidebarBody}>
        <AdminNav permissions={permissions} needsAction={needsAction} />
        <div className={styles.account}>
          <div className={styles.who}>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
            <span className={styles.role}>{roleName}</span>
          </div>
          <div className={styles.accountActions}>
            <Link href="/" className={styles.buttonSecondary}>Ke Toko</Link>
            <AdminSignOut />
          </div>
        </div>
      </div>
    </aside>
  );
}
