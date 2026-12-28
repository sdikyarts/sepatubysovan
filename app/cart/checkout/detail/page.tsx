"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCatalog } from "@/app/components/CatalogProvider";
import { Field } from "@/app/components/Field";
import { useCart } from "@/lib/store";
import { useProfile } from "@/lib/use-profile";
import { updateCheckout, useCheckout, useHydrated, type Contact } from "../../checkout-store";
import { CartShell, EmptyCart, OrderSummary, PageTitle, StepHeader, toLines } from "../../components";
import styles from "../../cart.module.css";

const crumbs = [{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }];

function ContactForm({ initial }: Readonly<{ initial: Contact }>) {
  const router = useRouter();
  const [contact, setContact] = useState(initial);

  return (
    <form className={styles.step} onSubmit={(event) => {
      event.preventDefault();
      updateCheckout({ contact });
      router.push("/cart/checkout/pengiriman");
    }}>
      <StepHeader title="1. Detail Kontak" active />
      <div className={styles.fields}>
        <Field label="Nama Customer" required autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
        <Field label="Email" required type="email" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
        <Field label="Nomor Telepon/WhatsApp" required type="tel" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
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
  const { user, profile, status } = useProfile();
  const lines = toLines(cart.items, catalog.find);
  // What was typed in this checkout wins; otherwise start from the customer's profile.
  const contact = checkout.contact ?? { name: user?.name ?? "", email: user?.email ?? "", phone: profile?.phone ?? "", taxInvoice: false };
  const waiting = !checkout.contact && status === "loading";

  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        <PageTitle title="Checkout" subtitle="Checkout prototipe, tidak ada pembayaran asli" />
        {hydrated && lines.length > 0 && (waiting ? <p aria-busy="true">Memuat detail kontak...</p> : <ContactForm initial={contact} />)}
        {hydrated && !lines.length && <EmptyCart />}
      </section>
      <OrderSummary lines={lines} shipping={checkout.shipping ?? "reguler"} />
    </CartShell>
  );
}
