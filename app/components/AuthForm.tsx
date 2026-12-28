"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Breadcrumb } from "../profil/ui";
import styles from "../account.module.css";
import { Field } from "./Field";
import Footer from "./Footer";
import Navbar from "./Navbar";
import shared from "./shared.module.css";

/**
 * Page layout and form shared by login, register and the password pages.
 * The submit button says `submitLabel`, or the title. `done` replaces the form once there's nothing left to fill in.
 */
export function AuthForm({ title, submitLabel = title, done, subtitle, error, pending, onChange, onSubmit, switchLink, children }: Readonly<{
  title: string;
  submitLabel?: string;
  done?: ReactNode;
  subtitle: string;
  error: string;
  pending: boolean;
  onChange: () => void;
  onSubmit: (data: FormData) => Promise<void>;
  switchLink: ReactNode; // line under the button that leads to the other page
  children: ReactNode; // the fields
}>) {
  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: title }]} />
        <div className={styles.formWrap}>
          <form
            className={styles.form}
            noValidate
            onChange={onChange}
            onSubmit={(event) => {
              event.preventDefault();
              void onSubmit(new FormData(event.currentTarget));
            }}
          >
            <div className={styles.heading}>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {done ?? (
              <>
                <div className={styles.fields}>
                  {children}
                  {error && <p className={styles.error} role="alert">{error}</p>}
                </div>
                <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Memproses..." : submitLabel}</button>
              </>
            )}
            <p className={styles.switch}>{switchLink}</p>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AuthInputs({ fields }: Readonly<{ fields: { name: string; label: string; type: string; autoComplete: string }[] }>) {
  return (
    <div className={styles.inputs}>
      {fields.map((field) => (
        <Field key={field.name} {...field} />
      ))}
    </div>
  );
}

export function AuthCheckbox({ name, children }: Readonly<{ name: string; children: ReactNode }>) {
  return (
    <label className={styles.checkbox}>
      <input type="checkbox" name={name} />
      <span className={styles.box}><Image src="/account/checkbox.svg" width={18} height={18} alt="" /></span>
      <span>{children}</span>
    </label>
  );
}
