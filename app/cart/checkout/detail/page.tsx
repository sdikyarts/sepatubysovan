"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/lib/store";
import { updateCheckout, useCheckout, useHydrated, type Contact } from "../../checkout-store";
import { CartShell, EmptyCart, OrderSummary, PageTitle, StepHeader, toLines } from "../../components";
import styles from "../../cart.module.css";
import { useCatalog } from "@/app/components/CatalogProvider";

const crumbs = [{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }];

function ContactForm({ initial }: Readonly<{ initial?: Contact }>) {
  const router = useRouter();
  const [contact, setContact] = useState<Contact>(initial ?? { name: "", email: "", phone: "", taxInvoice: false });

  return (
    <form className={styles.step} onSubmit={(event) => {
      event.preventDefault();
      updateCheckout({ contact });
      router.push("/cart/checkout/pengiriman");
    }}>
      <StepHeader title="1. Detail Kontak" active />
      <div className={styles.fields}>
        <input required aria-label="Nama Customer" placeholder="Nama Customer" autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
        <input required type="email" aria-label="Email" placeholder="Email" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
        <input required type="tel" aria-label="Nomor Telepon/WhatsApp" placeholder="Nomor Telepon/WhatsApp" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
      </div>
      <p className={styles.fieldHint}>Update mengenai pesanan akan dikirimkan melalui Email dan WhatsApp</p>
      <label className={styles.checkbox}>
        <input type="checkbox" checked={contact.taxInvoice} onChange={(e) => setContact({ ...contact, taxInvoice: e.target.checked })} />
        <span>Buat faktur pajak untuk perusahaan saya</span>
      </label>
      <button type="submit" className={styles.primaryButton}>Lanjutkan</button>
    </form>
  );
}

export default function CheckoutDetailPage() {
  const catalog = useCatalog();
  const cart = useCart();
  const checkout = useCheckout();
  const hydrated = useHydrated();
  const lines = toLines(cart.items, catalog.find);

  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        <PageTitle title="Checkout" subtitle="Checkout prototipe, tidak ada pembayaran asli" />
        {hydrated && lines.length > 0 && <ContactForm initial={checkout.contact} />}
        {hydrated && !lines.length && <EmptyCart />}
      </section>
      <OrderSummary lines={lines} shipping={checkout.shipping ?? "reguler"} />
    </CartShell>
  );
}
