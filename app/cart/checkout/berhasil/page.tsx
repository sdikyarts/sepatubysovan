"use client";

import Link from "next/link";
import { useCheckout, useHydrated } from "../../checkout-store";
import { CartShell, DetailList, OrderSummary, PaymentLogo, ShippingCard, addressRows, contactRows, toLines } from "../../components";
import styles from "../../cart.module.css";
import { useCatalog } from "@/app/components/CatalogProvider";

const crumbs = [
  { label: "Home", href: "/" },
  { label: "Cart", href: "/cart" },
  { label: "Checkout" },
  { label: "Pembayaran Berhasil" },
];

function formatPaidAt(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const time = date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":");
  return `${day}, ${time} WIB`;
}

/** When the order arrives: pickup is soon; express takes 1-2 working days, other couriers 2-4. */
function deliveryTime(shipping?: string) {
  if (shipping === "pickup") return "waktu dekat";
  return shipping === "express" ? "1-2 hari kerja" : "2-4 hari kerja";
}

export default function CheckoutSuccessPage() {
  const catalog = useCatalog();
  const checkout = useCheckout();
  const hydrated = useHydrated();
  const order = checkout.order;

  if (hydrated && (!order || !checkout.contact || !checkout.shipping || !checkout.payment)) {
    return (
      <CartShell crumbs={crumbs}>
        <section className={styles.left}>
          <div className={styles.titleBlock}>
            <h1>Belum Ada Pesanan</h1>
            <p>Tidak ada pembayaran terbaru di sesi ini.</p>
          </div>
          <Link href="/" className={styles.primaryButton}>Lanjut Belanja</Link>
        </section>
      </CartShell>
    );
  }

  if (!order || !checkout.contact || !checkout.shipping || !checkout.payment) return <CartShell crumbs={crumbs}>{null}</CartShell>;

  const lines = toLines(order.items, catalog.find);

  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        <div className={styles.titleBlock}>
          <h1>Pembayaran Berhasil</h1>
          <p>Terima kasih! Pesanan Anda sudah dibayar dan sedang kami proses.</p>
        </div>
        <output className={styles.paidBanner}>
          <strong>Pesanan Telah Dibayar</strong>
          <span>Pembayaran Anda sudah kami terima. Pesanan akan dikirim dalam {deliveryTime(checkout.shipping)}.</span>
          <em>Lunas</em>
        </output>
        <div className={styles.step}>
          <div className={styles.stepHeader}><h2>1. Detail Pesanan</h2></div>
          <dl className={styles.details}>
            <div><dt>Nomor Pesanan</dt><dd>{order.id}</dd></div>
            <div><dt>Tanggal Pembayaran</dt><dd>{formatPaidAt(order.paidAt)}</dd></div>
            <div><dt>Status Pesanan</dt><dd className={styles.status}>Dibayar</dd></div>
          </dl>
        </div>
        <div className={styles.step}>
          <div className={styles.stepHeader}><h2>2. Detail Kontak</h2></div>
          <DetailList rows={contactRows(checkout.contact)} />
        </div>
        <div className={styles.step}>
          <div className={styles.stepHeader}><h2>3. Tipe Pengiriman dan Alamat Pengiriman</h2></div>
          <div className={styles.subsection}>
            <h3 className={styles.subheading}>Tipe Pengiriman</h3>
            <ShippingCard id={checkout.shipping} wide />
          </div>
          {checkout.shipping !== "pickup" && checkout.address && (
            <div className={styles.subsection}>
              <h3 className={styles.subheading}>Alamat Pengiriman</h3>
              <DetailList rows={addressRows(checkout.address)} />
            </div>
          )}
        </div>
        <div className={styles.step}>
          <div className={styles.stepHeader}><h2>4. Metode Pembayaran</h2></div>
          <div className={styles.subsection}>
            <h3 className={styles.subheadingAccent}>Dibayar dengan</h3>
            <PaymentLogo id={checkout.payment} />
          </div>
        </div>
        <div className={styles.buttonPair}>
          <Link href={`/profil/riwayat-pesanan/${order.id}`} className={styles.primaryButton}>Lihat Pesanan Saya</Link>
          <Link href="/" className={styles.secondaryButton}>Lanjut Belanja</Link>
        </div>
      </section>
      <OrderSummary lines={lines} shipping={checkout.shipping} placedPromo={order.promo} showPromo={false} totalLabel="Total Dibayar" />
    </CartShell>
  );
}
