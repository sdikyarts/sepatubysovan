"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthCheckbox, AuthForm, AuthInputs } from "../components/AuthForm";
import { cameFromCheckout, openAfterAuth, useCheckoutQuery } from "@/lib/after-auth";
import { authClient } from "@/lib/auth/client";
import { authFailure } from "@/lib/auth/request";
import { isEmail } from "@/lib/email";
import { formText } from "@/lib/form";
import { PASSWORD_RULE, passwordProblem } from "@/lib/password";
import styles from "../account.module.css";

const fields = [
  { name: "name", label: "Nama Lengkap", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Nomor Telepon/WhatsApp", type: "tel", autoComplete: "tel" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
  { name: "confirm", label: "Konfirmasi Password", type: "password", autoComplete: "new-password" },
];

function validate(data: FormData) {
  const get = (key: string) => formText(data, key).trim();
  if (!get("name")) return "Masukkan nama lengkap Anda.";
  if (!isEmail(get("email"))) return "Masukkan email yang valid.";
  if (!/^\+?\d{9,15}$/.test(get("phone").replace(/[\s-]/g, ""))) return "Masukkan nomor telepon yang valid.";
  const password = formText(data, "password");
  const problem = passwordProblem(password, formText(data, "confirm"));
  if (problem) return problem;
  if (!data.get("terms")) return "Setujui Syarat & Ketentuan untuk melanjutkan.";
  return "";
}

export default function RegisterPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const checkoutQuery = useCheckoutQuery();

  async function signUp(data: FormData) {
    const message = validate(data);
    if (message) return setError(message);
    const get = (key: string) => formText(data, key).trim();
    setPending(true);
    const authError = await authFailure(authClient.signUp.email({ name: get("name"), email: get("email"), password: formText(data, "password") }));
    if (authError) {
      setPending(false);
      return setError(authError.code === "USER_ALREADY_EXISTS" || authError.status === 422 ? "Email sudah terdaftar. Silakan login." : "Gagal mendaftar. Coba lagi sebentar lagi.");
    }
    // Phone lives in our own customer_profiles table (Better Auth users have no phone field).
    await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: get("phone") }) });
    setPending(false);
    openAfterAuth(cameFromCheckout() ? "/cart/checkout/detail" : "/");
  }

  return (
    <AuthForm
      title="Daftar"
      subtitle="Buat akun untuk checkout dan simpan wishlist"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={signUp}
      switchLink={<>Sudah punya akun? <Link href={`/login${checkoutQuery}`}>Login</Link></>}
    >
      <AuthInputs fields={fields} />
      <p className={styles.hint}>{PASSWORD_RULE}</p>
      <AuthCheckbox name="terms">Saya setuju dengan <Link href="/syarat" target="_blank" className={styles.inlineLink}>Syarat &amp; Ketentuan</Link></AuthCheckbox>
    </AuthForm>
  );
}
