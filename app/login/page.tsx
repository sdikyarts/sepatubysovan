"use client";

import Link from "next/link";
import { useState } from "react";
import { cameFromCheckout, openAfterAuth, useCheckoutQuery } from "@/lib/after-auth";
import { authClient } from "@/lib/auth/client";
import { authFailure } from "@/lib/auth/request";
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
  const checkoutQuery = useCheckoutQuery();

  async function signIn(data: FormData) {
    const email = formText(data, "email").trim();
    const password = formText(data, "password");
    if (!isEmail(email)) return setError("Masukkan email yang valid.");
    if (!password) return setError("Masukkan password Anda.");
    setPending(true);
    const authError = await authFailure(authClient.signIn.email({ email, password, rememberMe: data.get("remember") === "on" }));
    setPending(false);
    if (authError) {
      return setError(authError.status === 401 || authError.code === "INVALID_EMAIL_OR_PASSWORD" ? "Email atau password salah." : "Gagal login. Coba lagi sebentar lagi.");
    }
    if (cameFromCheckout()) return openAfterAuth("/cart/checkout/detail");
    // Staff land in the admin area; customers on the homepage.
    const isStaff = (await fetch("/api/admin/me").catch(() => null))?.ok;
    openAfterAuth(isStaff ? "/admin" : "/");
  }

  return (
    <AuthForm
      title="Login"
      subtitle="Login untuk melihat pesanan dan wishlist Anda"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={signIn}
      switchLink={<>Belum punya akun? <Link href={`/register${checkoutQuery}`}>Daftar sekarang</Link></>}
    >
      <AuthInputs fields={fields} />
      <div className={styles.row}>
        <AuthCheckbox name="remember">Ingat saya</AuthCheckbox>
        <Link className={styles.link} href="/lupa-password">Lupa password?</Link>
      </div>
    </AuthForm>
  );
}
