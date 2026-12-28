"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AdminPromo } from "@/lib/admin-promos";
import { formatIdr } from "@/lib/products";
import { promoStatus } from "@/lib/promo";
import { setPromoActiveAction } from "./actions";
import { discountText, periodText, promoTone, usageText } from "./format";
import styles from "../admin.module.css";

/** On phones each row becomes a block, with every cell's `data-label` as its heading. */
export function PromoTable({ promos, today, canManage }: Readonly<{ promos: AdminPromo[]; today: string; canManage: boolean }>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  if (!promos.length) {
    return (
      <p className={styles.state}>
        {canManage ? "Belum ada kode promo. Buat yang pertama dengan tombol Buat Kode Promo." : "Belum ada kode promo. Owner atau Admin Toko bisa membuatnya."}
      </p>
    );
  }

  const toggle = (promo: AdminPromo) =>
    startTransition(async () => {
      setError("");
      const result = await setPromoActiveAction(promo.code, !promo.active);
      if (!result.ok) setError(result.error);
      router.refresh();
    });

  return (
    <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <table className={`${styles.table} ${styles.stackOnPhone}`} aria-busy={pending}>
        <thead>
          <tr>
            <th scope="col">Kode</th>
            <th scope="col">Status</th>
            <th scope="col">Potongan</th>
            <th scope="col">Berlaku</th>
            <th scope="col">Dipakai</th>
            {canManage && <th scope="col">Izinkan dipakai</th>}
          </tr>
        </thead>
        <tbody>
          {promos.map((p) => {
            const status = promoStatus(p, today);
            return (
              <tr key={p.code}>
                <td data-label="Kode"><Link href={`/admin/promo/${p.code}`} className={styles.tableLink}>{p.code}</Link></td>
                <td data-label="Status"><span className={styles.status} data-tone={promoTone(status)}>{status}</span></td>
                <td data-label="Potongan" className={styles.keepTogether}>
                  <div>
                    {discountText(p)}
                    {p.maxDiscount !== null && <span className={styles.sub}>Maksimal IDR {formatIdr(p.maxDiscount)}</span>}
                    {p.minSubtotal > 0 && <span className={styles.sub}>Belanja minimal IDR {formatIdr(p.minSubtotal)}</span>}
                  </div>
                </td>
                <td data-label="Berlaku" className={styles.keepTogether}>{periodText(p)}</td>
                <td data-label="Dipakai" className={styles.keepTogether}>
                  <div>
                    {usageText(p)}
                    {p.oncePerCustomer && <span className={styles.sub}>Satu kali per akun</span>}
                  </div>
                </td>
                {canManage && (
                  <td data-label="Izinkan dipakai">
                    <button type="button" className={styles.switch} aria-pressed={p.active} aria-label={`Izinkan ${p.code} dipakai`}
                      disabled={pending} onClick={() => toggle(p)}>
                      {p.active ? "Ya" : "Tidak"}
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
