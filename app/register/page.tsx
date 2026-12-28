"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthCheckbox, AuthForm, AuthInputs } from "../components/AuthForm";
import { leaveAuthPage } from "@/lib/after-auth";
import { authClient } from "@/lib/auth/client";
import { isEmail } from "@/lib/email";
import { formText } from "@/lib/form";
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
  if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
    return "Password minimal 8 karakter, kombinasi huruf dan angka.";
  }
  if (password !== data.get("confirm")) return "Konfirmasi password tidak sama.";
  if (!data.get("terms")) return "Setujui Syarat & Ketentuan untuk melanjutkan.";
  return "";
}

export default function RegisterPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signUp(data: FormData) {
    const message = validate(data);
    if (message) return setError(message);
    const get = (key: string) => formText(data, key).trim();
    setPending(true);
    const { error: authError } = await authClient.signUp.email({ name: get("name"), email: get("email"), password: formText(data, "password") });
    if (authError) {
      setPending(false);
      return setError(authError.code === "USER_ALREADY_EXISTS" || authError.status === 422 ? "Email sudah terdaftar. Silakan masuk." : "Gagal mendaftar. Coba lagi sebentar lagi.");
    }
    // Phone lives in our own customer_profiles table (Better Auth users have no phone field).
    await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: get("phone") }) });
    setPending(false);
    leaveAuthPage("/profil");
  }

  return (
    <AuthForm
      title="Daftar"
      subtitle="Buat akun untuk checkout lebih cepat dan simpan wishlist"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={signUp}
      switchLink={<>Sudah punya akun? <Link href="/login">Masuk</Link></>}
    >
      <AuthInputs fields={fields} />
      <p className={styles.hint}>Password minimal 8 karakter, kombinasi huruf dan angka</p>
      <AuthCheckbox name="terms">Saya setuju dengan Syarat &amp; Ketentuan sepatubysovan</AuthCheckbox>
    </AuthForm>
  );
}
