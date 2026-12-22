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
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Daftar" }]} />
        <div className={styles.formWrap}>
          <form
            className={styles.form}
            noValidate
            onChange={() => setError("")}
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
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
              router.push("/profil");
              router.refresh();
            }}
          >
            <div className={styles.heading}>
              <h1>Daftar</h1>
              <p>Buat akun untuk checkout lebih cepat dan simpan wishlist</p>
            </div>
            <div className={styles.fields}>
              <div className={styles.inputs}>
                {fields.map((field) => (
                  <input key={field.name} className={styles.input} name={field.name} type={field.type} placeholder={field.label} aria-label={field.label} autoComplete={field.autoComplete} />
                ))}
              </div>
              <p className={styles.hint}>Password minimal 8 karakter, kombinasi huruf dan angka</p>
              <label className={styles.checkbox}>
                <input type="checkbox" name="terms" />
                <span className={styles.box}><Image src="/account/checkbox.svg" width={18} height={18} alt="" /></span>
                <span>Saya setuju dengan Syarat &amp; Ketentuan sepatubysovan</span>
              </label>
              {error && <p className={styles.error} role="alert">{error}</p>}
            </div>
            <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Memproses..." : "Daftar"}</button>
            <p className={styles.switch}>Sudah punya akun? <Link href="/login">Masuk</Link></p>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
