"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { authClient } from "@/lib/auth/client";
import { CartShell, PageTitle } from "../components";
import styles from "../cart.module.css";

const crumbs = [{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }];

/** Signed-out visitors log in or register first, then come back to checkout with the same cart. */
export function CheckoutGate({ children }: Readonly<{ children: ReactNode }>) {
  const { data: session, isPending } = authClient.useSession();
  if (session?.user) return children;
  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        {isPending ? (
          <p aria-busy="true">Memuat checkout...</p>
        ) : (
          <>
            <PageTitle title="Login untuk checkout" subtitle="Pesanan tersimpan di akun Anda, dan isi cart tetap ada setelah login." />
            <div className={styles.actionStack}>
              <Link href="/login?lanjut=checkout" className={styles.primaryButton}>Login</Link>
              <Link href="/register?lanjut=checkout" className={styles.secondaryButton}>Daftar akun baru</Link>
            </div>
          </>
        )}
      </section>
    </CartShell>
  );
}
