"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { authFailure } from "@/lib/auth/request";
import { isEmail } from "@/lib/email";
import { formText } from "@/lib/form";
import { AuthForm, AuthInputs } from "../components/AuthForm";

const fields = [{ name: "email", label: "Email", type: "email", autoComplete: "email" }];

export default function ForgotPasswordPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function requestLink(data: FormData) {
    const email = formText(data, "email").trim();
    if (!isEmail(email)) return setError("Masukkan email yang valid.");
    setPending(true);
    const authError = await authFailure(authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` }));
    setPending(false);
    if (authError) return setError(authError.status === 429 ? "Terlalu banyak permintaan. Tunggu beberapa menit, lalu coba lagi." : "Tautan gagal dikirim. Coba lagi sebentar lagi.");
    setSentTo(email);
  }

  return (
    <AuthForm
      title="Lupa Password"
      submitLabel="Kirim Tautan"
      subtitle="Kami akan mengirim tautan untuk membuat password baru"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={requestLink}
      // Worded the same whether or not the account exists, so nobody can test which emails are registered.
      done={sentTo ? <output>Jika {sentTo} terdaftar, tautannya sudah kami kirim. Cek juga folder spam. Tautan hanya berlaku sebentar, jadi segera buka.</output> : undefined}
      switchLink={<>Ingat password Anda? <Link href="/login">Masuk</Link></>}
    >
      <AuthInputs fields={fields} />
    </AuthForm>
  );
}
