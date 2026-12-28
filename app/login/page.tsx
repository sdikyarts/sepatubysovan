"use client";

import Link from "next/link";
import { useState } from "react";
import { leaveAuthPage, returnPath } from "@/lib/after-auth";
import { authClient } from "@/lib/auth/client";
import { isEmail } from "@/lib/email";
import { formText } from "@/lib/form";
import styles from "../account.module.css";
import { AuthCheckbox, AuthForm, AuthInputs } from "../components/AuthForm";

const fields = [
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
];

export default function LoginPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn(data: FormData) {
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
    const redirectTo = new URLSearchParams(window.location.search).get("redirectTo");
    leaveAuthPage(returnPath(redirectTo, window.location.origin) ?? (isStaff ? "/admin" : "/"));
  }

  return (
    <AuthForm
      title="Masuk"
      subtitle="Masuk untuk melihat pesanan dan wishlist Anda"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={signIn}
      switchLink={<>Belum punya akun? <Link href="/register">Daftar sekarang</Link></>}
    >
      <AuthInputs fields={fields} />
      <div className={styles.row}>
        <AuthCheckbox name="remember">Ingat saya</AuthCheckbox>
        <a className={styles.link} href="mailto:halo@sepatubysovan.com?subject=Lupa%20password">Lupa password?</a>
      </div>
    </AuthForm>
  );
}
