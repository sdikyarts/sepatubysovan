"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import styles from "../account.module.css";

// Signed-in customer's name, email (Neon Auth) and phone (customer_profiles in Postgres).
export function useAccount() {
  const { data: session, isPending } = authClient.useSession();
  const [phone, setPhone] = useState<string | null>(null);
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : { phone: null }))
      .then((d) => setPhone(d.phone))
      .catch(() => setPhone(null)); // offline: show the profile without a phone number
  }, [userId]);
  return { user: session?.user, phone, isPending };
}

export function Greeting() {
  const { user } = useAccount();
  return <p>Halo{user ? `, ${user.name}` : ""}! Kelola data akun dan alamat Anda di sini.</p>;
}

export function ContactDetails() {
  const { user, phone } = useAccount();
  return (
    <dl className={styles.details}>
      <dt>Nama Customer</dt><dd>{user?.name ?? "-"}</dd>
      <dt>Email</dt><dd>{user?.email ?? "-"}</dd>
      <dt>Nomor Telepon/WhatsApp</dt><dd>{phone ?? "-"}</dd>
    </dl>
  );
}

/** Shown only to staff accounts: a way into the admin area. */
export function AdminLink() {
  const { user } = useAccount();
  const [isStaff, setIsStaff] = useState(false);
  useEffect(() => {
    if (!user) return;
    fetch("/api/admin/me").then((r) => setIsStaff(r.ok)).catch(() => {});
  }, [user]);
  if (!isStaff) return null;
  return <a href="/admin" className={styles.primary}>Buka Area Admin</a>;
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button type="button" className={styles.secondary} onClick={async () => {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    }}>
      Keluar
    </button>
  );
}
