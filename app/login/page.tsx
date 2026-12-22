"use client";

import { formText } from "@/lib/form";
import { isEmail } from "@/lib/email";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { useState } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import shared from "../components/shared.module.css";
import { Breadcrumb } from "../profil/ui";
import styles from "../account.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Masuk" }]} />
        <div className={styles.formWrap}>
          <form
            className={styles.form}
            noValidate
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const email = formText(data, "email").trim();
              const password = formText(data, "password");
              if (!isEmail(email)) return setError("Masukkan email yang valid.");
              if (!password) return setError("Masukkan password Anda.");
              setPending(true);
              const { error: authError } = await authClient.signIn.email({ email, password, rememberMe: data.get("remember") === "on" });
              setPending(false);
              if (authError) {
                return setError(authError.status === 401 || authError.code === "INVALID_EMAIL_OR_PASSWORD" ? "Email atau password salah." : "Gagal masuk. Coba lagi sebentar lagi.");
              }
              // Staff land in the admin area; customers on the homepage.
              const isStaff = (await fetch("/api/admin/me").catch(() => null))?.ok;
              router.push(new URLSearchParams(window.location.search).get("redirectTo") ?? (isStaff ? "/admin" : "/"));
              router.refresh();
            }}
          >
            <div className={styles.heading}>
              <h1>Masuk</h1>
              <p>Masuk untuk melihat pesanan dan wishlist Anda</p>
            </div>
            <div className={styles.fields}>
              <div className={styles.inputs}>
                <input className={styles.input} name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="email" onChange={() => setError("")} />
                <input className={styles.input} name="password" type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" onChange={() => setError("")} />
              </div>
              <div className={styles.row}>
                <label className={styles.checkbox}>
                  <input type="checkbox" name="remember" />
                  <span className={styles.box}><Image src="/account/checkbox.svg" width={18} height={18} alt="" /></span>
                  <span>Ingat saya</span>
                </label>
                <a className={styles.link} href="mailto:halo@sepatubysovan.com?subject=Lupa%20password">Lupa password?</a>
              </div>
              {error && <p className={styles.error} role="alert">{error}</p>}
            </div>
            <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Memproses..." : "Masuk"}</button>
            <p className={styles.switch}>Belum punya akun? <Link href="/register">Daftar sekarang</Link></p>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
