"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminPromo } from "@/lib/admin-promos";
import { formatIdr } from "@/lib/products";
import { promoStatus } from "@/lib/promo";
import { formatDateTime } from "../pesanan/format";
import { createPromoAction, updatePromoAction } from "./actions";
import { promoTone, usageText } from "./format";
import { PromoForm } from "./promo-form";
import styles from "../admin.module.css";

export function NewPromo({ today }: Readonly<{ today: string }>) {
  const router = useRouter();
  return (
    <section className={styles.panel} aria-label="Kode promo baru">
      <PromoForm
        initial={{ code: "", kind: "percent", value: "", maxDiscount: "", minSubtotal: "", startsOn: today, endsOn: "", usageLimit: "", oncePerCustomer: true }}
        submitLabel="Buat kode promo"
        onSubmit={async (input) => {
          const result = await createPromoAction(input);
          if (result.ok) router.push("/admin/promo");
          return result;
        }}
      />
    </section>
  );
}

export function PromoEditor({ promo, today, canManage }: Readonly<{ promo: AdminPromo; today: string; canManage: boolean }>) {
  const router = useRouter();
  const status = promoStatus(promo, today);
  return (
    <div className={styles.stack}>
      <Link href="/admin/promo" className={styles.back}>Kembali ke daftar kode promo</Link>
      <div className={styles.headline}>
        <h1>{promo.code}</h1>
        <span className={styles.status} data-tone={promoTone(status)}>{status}</span>
      </div>
      <div className={styles.detail}>
        <section className={styles.panel} aria-labelledby="aturan">
          <h2 id="aturan">Aturan</h2>
          {!canManage && <p className={styles.hint}>Role Anda hanya bisa melihat kode promo.</p>}
          <PromoForm
            initial={{
              kind: promo.kind, value: String(promo.value), maxDiscount: String(promo.maxDiscount ?? ""), minSubtotal: String(promo.minSubtotal || ""),
              startsOn: promo.startsOn, endsOn: promo.endsOn ?? "", usageLimit: String(promo.usageLimit ?? ""), oncePerCustomer: promo.oncePerCustomer,
            }}
            submitLabel="Simpan aturan"
            disabled={!canManage}
            onSubmit={async (input) => {
              const result = await updatePromoAction(promo.code, input);
              if (result.ok) router.refresh();
              return result;
            }}
          />
          {canManage && <p className={styles.hint}>Perubahan berlaku untuk pesanan berikutnya. Pesanan yang sudah dibuat tidak berubah.</p>}
        </section>
        <aside className={styles.panel} aria-labelledby="pemakaian">
          <h2 id="pemakaian">Pemakaian</h2>
          <dl className={styles.facts}>
            <dt>Dipakai</dt><dd>{usageText(promo)}</dd>
            <dt>Total potongan</dt><dd>IDR {formatIdr(promo.discountGiven)}</dd>
            <dt>Dibuat</dt><dd>{promo.createdBy}<span className={styles.sub}>{formatDateTime(promo.createdAt)}</span></dd>
            {promo.updatedAt !== promo.createdAt && <><dt>Diubah</dt><dd>{promo.updatedBy}<span className={styles.sub}>{formatDateTime(promo.updatedAt)}</span></dd></>}
          </dl>
        </aside>
      </div>
    </div>
  );
}
