"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/store";
import { promoDiscount } from "@/lib/promo";
import { paymentGroups, shippingOptions, updateCheckout, useCheckout, useHydrated, type PaymentId, type PlacedOrder } from "../../checkout-store";
import { CartShell, DetailList, EmptyCart, OrderSummary, PageTitle, PaymentLogo, ShippingCard, StepHeader, addressRows, contactRows, subtotalOf, toLines } from "../../components";
import styles from "../../cart.module.css";
import { useCatalog } from "@/app/components/CatalogProvider";

const crumbs = [{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }];

function orderId(date: Date) {
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `SBS-${stamp}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

export default function CheckoutPaymentPage() {
  const catalog = useCatalog();
  const router = useRouter();
  const cart = useCart();
  const checkout = useCheckout();
  const hydrated = useHydrated();
  const lines = toLines(cart.items, catalog.find);
  // Figma 43:1615 = choosing a method; 43:1952 / 43:2188 = method confirmed, ready to pay.
  const [choosing, setChoosing] = useState(true);
  const [selected, setSelected] = useState<PaymentId>();
  const [error, setError] = useState("");
  const payment = selected ?? checkout.payment;
  const missingStep = hydrated && lines.length > 0 && (!checkout.contact || !checkout.shipping);

  useEffect(() => {
    if (missingStep) router.replace(checkout.contact ? "/cart/checkout/pengiriman" : "/cart/checkout/detail");
  }, [missingStep, checkout.contact, router]);

  const [paying, setPaying] = useState(false);

  async function pay() {
    const shippingCost = shippingOptions[checkout.shipping!].cost;
    const subtotal = subtotalOf(lines);
    const discount = checkout.promo ? promoDiscount(checkout.promo, subtotal) : 0;
    // A code the cart no longer qualifies for shows no discount, so it isn't sent either.
    const promo = checkout.promo && discount > 0 ? { code: checkout.promo.code, discount } : undefined;
    let order: PlacedOrder = { id: orderId(new Date()), paidAt: new Date().toISOString(), items: cart.items, shippingCost, promo, total: subtotal - discount + shippingCost };
    setPaying(true);
    // Signed-in customers: save the order to their account (server re-prices it). Guests (401) keep a browser-only order.
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart.items, shipping: checkout.shipping, payment, contact: checkout.contact, address: checkout.address ?? null, promoCode: promo?.code }),
    }).catch(() => null);
    if (response?.ok) {
      const { order: saved } = await response.json();
      order = {
        id: saved.id, paidAt: saved.createdAt, items: cart.items, shippingCost: saved.shippingCost, total: saved.total,
        promo: saved.promoCode ? { code: saved.promoCode, discount: saved.discount } : undefined,
      };
    } else if (response?.status !== 401) {
      setPaying(false);
      const body = await response?.json().catch(() => null);
      return setError(body?.error ?? "Pembayaran gagal diproses. Coba lagi sebentar lagi.");
    }
    updateCheckout({ payment, order, promo: undefined });
    cart.clear();
    router.push("/cart/checkout/berhasil");
  }

  const ready = hydrated && !missingStep;

  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        <PageTitle title="Checkout" subtitle="Checkout prototipe, tidak ada pembayaran asli" />
        {ready && !lines.length && <EmptyCart />}
        {ready && lines.length > 0 && (
          <>
            <div className={styles.step}>
              <StepHeader title="1. Detail Kontak" editHref="/cart/checkout/detail" />
              <DetailList rows={contactRows(checkout.contact!)} />
            </div>
            <div className={styles.step}>
              <StepHeader title="2. Tipe Pengiriman dan Alamat Pengiriman" editHref="/cart/checkout/pengiriman" />
              <div className={styles.subsection}>
                <h3 className={styles.subheading}>Tipe Pengiriman</h3>
                <ShippingCard id={checkout.shipping!} wide />
              </div>
              {checkout.shipping !== "pickup" && checkout.address && (
                <div className={styles.subsection}>
                  <h3 className={styles.subheading}>Alamat Pengiriman</h3>
                  <DetailList rows={addressRows(checkout.address)} />
                </div>
              )}
            </div>

            {choosing ? (
              <form className={styles.step} onSubmit={(event) => {
                event.preventDefault();
                if (!payment) {
                  setError("Pilih metode pembayaran terlebih dahulu.");
                  return;
                }
                updateCheckout({ payment });
                setChoosing(false);
              }}>
                <StepHeader title="3. Metode Pembayaran" active />
                <div className={styles.paymentGroups}>
                  {paymentGroups.map((group) => (
                    <div key={group.title} className={styles.subsection}>
                      <h3 className={styles.subheadingAccent}>{group.title}</h3>
                      <div role="radiogroup" aria-label={group.title} className={styles.paymentRow}>
                        {group.methods.map((method) => (
                          <button
                            key={method.id}
                            type="button"
                            role="radio"
                            aria-checked={payment === method.id}
                            className={styles.paymentOption}
                            data-dimmed={Boolean(payment) && payment !== method.id}
                            onClick={() => { setSelected(method.id); setError(""); }}
                          >
                            <PaymentLogo id={method.id} />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                <button type="submit" className={styles.primaryButton}>Lanjutkan</button>
              </form>
            ) : (
              <div className={styles.step}>
                <div className={styles.stepHeader}>
                  <h2>3. Metode Pembayaran</h2>
                  <button type="button" className={styles.editLink} onClick={() => setChoosing(true)}>Edit</button>
                </div>
                <div className={styles.subsection}>
                  <h3 className={styles.subheadingAccent}>Metode Pembayaran Terpilih</h3>
                  <PaymentLogo id={payment!} />
                </div>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                <button type="button" className={styles.primaryButton} onClick={pay} disabled={paying}>{paying ? "Memproses..." : "Bayar Pesanan"}</button>
              </div>
            )}
          </>
        )}
      </section>
      <OrderSummary lines={lines} shipping={checkout.shipping ?? "reguler"} />
    </CartShell>
  );
}
