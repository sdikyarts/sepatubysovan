"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/store";
import { shippingOptions, updateCheckout, useCheckout, useHydrated, type Address, type ShippingId } from "../../checkout-store";
import { CartShell, DetailList, EmptyCart, OrderSummary, PageTitle, ShippingCard, StepHeader, contactRows, toLines } from "../../components";
import styles from "../../cart.module.css";
import { useCatalog } from "@/app/components/CatalogProvider";
import { AddressFields, blankAddress } from "@/app/components/Field";
import { useProfile } from "@/lib/use-profile";

const crumbs = [{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }];

function ShippingForm({ initialShipping, initialAddress, onShippingChange }: Readonly<{
  initialShipping?: ShippingId;
  initialAddress: Address;
  onShippingChange: (id: ShippingId) => void;
}>) {
  const router = useRouter();
  const [shipping, setShipping] = useState<ShippingId | undefined>(initialShipping);
  const [address, setAddress] = useState(initialAddress);
  const [error, setError] = useState("");
  const pickup = shipping === "pickup";

  return (
    <form className={styles.step} onSubmit={(event) => {
      event.preventDefault();
      if (!shipping) {
        setError("Pilih tipe pengiriman terlebih dahulu.");
        return;
      }
      updateCheckout({ shipping, address: pickup ? blankAddress : address });
      router.push("/cart/checkout/pembayaran");
    }}>
      <StepHeader title="2. Tipe Pengiriman dan Alamat Pengiriman" active />
      <div className={styles.subsection}>
        <h3 className={styles.subheading}>Tipe Pengiriman</h3>
        <div role="radiogroup" aria-label="Tipe Pengiriman" className={styles.shippingGrid} data-has-selection={Boolean(shipping)}>
          {(Object.keys(shippingOptions) as ShippingId[]).map((id) => (
            <ShippingCard key={id} id={id} selected={shipping === id} onSelect={() => {
              setShipping(id);
              setError("");
              onShippingChange(id);
            }} />
          ))}
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </div>
      {!pickup && (
        <div className={styles.subsection}>
          <h3 className={styles.subheading}>Alamat Pengiriman</h3>
          <AddressFields value={address} onChange={setAddress} />
        </div>
      )}
      <button type="submit" className={styles.primaryButton}>Lanjutkan</button>
    </form>
  );
}

export default function CheckoutShippingPage() {
  const catalog = useCatalog();
  const router = useRouter();
  const cart = useCart();
  const checkout = useCheckout();
  const hydrated = useHydrated();
  const { profile, status } = useProfile();
  const lines = toLines(cart.items, catalog.find);
  const [previewShipping, setPreviewShipping] = useState<ShippingId>();

  // An address typed in this checkout wins; otherwise start from the saved one.
  const typedAddress = checkout.address?.street ? checkout.address : undefined;
  const waiting = !typedAddress && status === "loading";
  const missingContact = hydrated && lines.length > 0 && !checkout.contact;

  useEffect(() => {
    if (missingContact) router.replace("/cart/checkout/detail");
  }, [missingContact, router]);

  return (
    <CartShell crumbs={crumbs}>
      <section className={styles.left}>
        <PageTitle title="Checkout" subtitle="Checkout prototipe, tidak ada pembayaran asli" />
        {hydrated && !missingContact && !lines.length && <EmptyCart />}
        {hydrated && !missingContact && lines.length > 0 && (
          <>
            <div className={styles.step}>
              <StepHeader title="1. Detail Kontak" editHref="/cart/checkout/detail" />
              <DetailList rows={contactRows(checkout.contact!)} />
            </div>
            {waiting
              ? <p aria-busy="true">Memuat alamat...</p>
              : <ShippingForm initialShipping={checkout.shipping} initialAddress={typedAddress ?? profile?.address ?? blankAddress} onShippingChange={setPreviewShipping} />}
          </>
        )}
      </section>
      <OrderSummary lines={lines} shipping={previewShipping ?? checkout.shipping ?? "reguler"} />
    </CartShell>
  );
}
