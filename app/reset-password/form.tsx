"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { authFailure } from "@/lib/auth/request";
import { formText } from "@/lib/form";
import { PASSWORD_RULE, passwordProblem } from "@/lib/password";
import { AuthForm, AuthInputs } from "../components/AuthForm";
import styles from "../account.module.css";

const fields = [
  { name: "password", label: "Password Baru", type: "password", autoComplete: "new-password" },
  { name: "confirm", label: "Konfirmasi Password Baru", type: "password", autoComplete: "new-password" },
];

export function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<"form" | "expired" | "saved">(token && !params.get("error") ? "form" : "expired");

  async function save(data: FormData) {
    const password = formText(data, "password");
    const problem = passwordProblem(password, formText(data, "confirm"));
    if (problem || !token) return setError(problem);
    setPending(true);
    const authError = await authFailure(authClient.resetPassword({ newPassword: password, token }));
    setPending(false);
    if (authError?.code === "INVALID_TOKEN") return setState("expired");
    if (authError) return setError("Password gagal disimpan. Coba lagi sebentar lagi.");
    setState("saved");
  }

  const done = {
    form: undefined,
    expired: (
      <>
        <p role="alert">Tautan ini tidak valid, sudah dipakai, atau sudah kedaluwarsa. Minta tautan baru untuk melanjutkan.</p>
        <Link href="/lupa-password" className={styles.primary}>Minta Tautan Baru</Link>
      </>
    ),
    saved: (
      <>
        <output>Password baru tersimpan. Masuk dengan password baru Anda.</output>
        <Link href="/login" className={styles.primary}>Masuk</Link>
      </>
    ),
  }[state];

  return (
    <AuthForm
      title="Password Baru"
      submitLabel="Simpan Password"
      subtitle="Buat password baru untuk akun Anda"
      error={error}
      pending={pending}
      onChange={() => setError("")}
      onSubmit={save}
      done={done}
      switchLink={state === "saved" ? null : <>Ingat password Anda? <Link href="/login">Masuk</Link></>}
    >
      <AuthInputs fields={fields} />
      <p className={styles.hint}>{PASSWORD_RULE}</p>
    </AuthForm>
  );
}
