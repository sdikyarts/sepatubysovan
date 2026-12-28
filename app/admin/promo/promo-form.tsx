"use client";

import { useState } from "react";
import type { PromoInput } from "@/lib/admin-promos";
import { formatIdr } from "@/lib/products";
import { promoDiscount } from "@/lib/promo";
import type { ActionResult } from "./actions";
import styles from "../admin.module.css";

const digits = (text: string) => text.replace(/\D/g, "");

/** Whole-number field shown as "50.000" while `value` and `onValue` use plain digits. */
function NumberInput({ value, onValue, ...props }: Readonly<{ id: string; value: string; onValue: (value: string) => void; required?: boolean; "aria-describedby"?: string }>) {
  return (
    <input
      {...props}
      inputMode="numeric"
      value={value && Number(value).toLocaleString("id-ID")}
      onChange={(event) => {
        const input = event.currentTarget;
        const digitsAfterCaret = digits(input.value.slice(input.selectionStart ?? input.value.length)).length;
        onValue(digits(input.value).slice(0, 12));
        // Regrouping moves the text, so put the caret back before the same digits.
        requestAnimationFrame(() => {
          let position = input.value.length;
          for (let left = digitsAfterCaret; left > 0 && position > 0; position--) if (/\d/.test(input.value[position - 1])) left--;
          input.setSelectionRange(position, position);
        });
      }}
    />
  );
}

/** Works out the discount on a sample cart, so staff can check the numbers before saving. */
function example(values: PromoInput) {
  const value = Number(values.value);
  if (!value || (values.kind === "percent" && value > 100)) return null;
  const minSubtotal = Number(values.minSubtotal);
  const subtotal = Math.max(1_000_000, minSubtotal);
  const discount = promoDiscount(
    { kind: values.kind === "percent" ? "percent" : "amount", value, maxDiscount: values.kind === "percent" ? Number(values.maxDiscount) || null : null, minSubtotal },
    subtotal,
  );
  return `Contoh: belanja IDR ${formatIdr(subtotal)} dipotong IDR ${formatIdr(discount)}.`;
}

/** Shared by "Buat Kode Promo" and the edit page. `initial.code` is set only when creating. */
export function PromoForm({ initial, submitLabel, disabled = false, onSubmit }: Readonly<{
  initial: PromoInput;
  submitLabel: string;
  disabled?: boolean;
  onSubmit: (input: PromoInput) => Promise<ActionResult>;
}>) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const change = (patch: Partial<PromoInput>) => {
    setValues((v) => ({ ...v, ...patch }));
    setMessage(null);
  };
  const percent = values.kind === "percent";
  const sample = example(values);

  return (
    <form
      className={styles.form}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage(null);
        const result = await onSubmit(values).catch((): ActionResult => ({ ok: false, error: "Koneksi terputus. Coba simpan lagi." }));
        setBusy(false);
        setMessage(result.ok ? { kind: "success", text: "Tersimpan." } : { kind: "error", text: result.error });
      }}
    >
      <fieldset disabled={disabled || busy} className={`${styles.form} ${styles.fieldset}`}>
        {initial.code !== undefined && (
          <div className={styles.field}>
            <label htmlFor="promo-code">Kode</label>
            <input id="promo-code" value={values.code} required minLength={3} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              aria-describedby="promo-code-hint" onChange={(e) => change({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
            <span id="promo-code-hint" className={styles.hint}>3 sampai 20 huruf atau angka. Kode tidak bisa diganti setelah dibuat.</span>
          </div>
        )}

        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label htmlFor="promo-kind">Jenis potongan</label>
            <select id="promo-kind" value={values.kind} onChange={(e) => change({ kind: e.target.value, value: "", maxDiscount: "" })}>
              <option value="percent">Persen</option>
              <option value="amount">Nominal (IDR)</option>
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="promo-value">{percent ? "Besar potongan (%)" : "Besar potongan (IDR)"}</label>
            <NumberInput id="promo-value" value={values.value} required aria-describedby={sample ? "promo-sample" : undefined} onValue={(value) => change({ value })} />
          </div>
          {percent && (
            <div className={styles.field}>
              <label htmlFor="promo-max">Potongan maksimal (IDR, opsional)</label>
              <NumberInput id="promo-max" value={values.maxDiscount} onValue={(maxDiscount) => change({ maxDiscount })} />
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor="promo-min">Belanja minimal (IDR, opsional)</label>
            <NumberInput id="promo-min" value={values.minSubtotal} onValue={(minSubtotal) => change({ minSubtotal })} />
          </div>
        </div>
        {sample && <p id="promo-sample" className={styles.success}>{sample}</p>}

        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label htmlFor="promo-start">Mulai berlaku</label>
            <input id="promo-start" type="date" value={values.startsOn} required onChange={(e) => change({ startsOn: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label htmlFor="promo-end">Hari terakhir (opsional)</label>
            <input id="promo-end" type="date" value={values.endsOn} min={values.startsOn} onChange={(e) => change({ endsOn: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label htmlFor="promo-limit">Kuota pemakaian (opsional)</label>
            <NumberInput id="promo-limit" value={values.usageLimit} aria-describedby="promo-limit-hint" onValue={(usageLimit) => change({ usageLimit })} />
            <span id="promo-limit-hint" className={styles.hint}>Jumlah pesanan dari semua customer. Pesanan yang dibatalkan tidak dihitung.</span>
          </div>
        </div>
        <label className={`${styles.check} ${styles.alignStart}`}>
          <input type="checkbox" checked={values.oncePerCustomer} onChange={(e) => change({ oncePerCustomer: e.target.checked })} />
          <span>Satu kali per akun</span>
        </label>

        {!disabled && <button type="submit" className={`${styles.button} ${styles.alignStart}`}>{busy ? "Menyimpan..." : submitLabel}</button>}
      </fieldset>
      {message && (message.kind === "error" ? <p className={styles.error} role="alert">{message.text}</p> : <output className={styles.success}>{message.text}</output>)}
    </form>
  );
}
