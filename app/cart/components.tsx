"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useState, type ReactNode } from "react";
import Footer from "@/app/components/Footer";
import Navbar from "@/app/components/Navbar";
import { OldPrice } from "@/app/components/OldPrice";
import shared from "@/app/components/shared.module.css";
import { formatIdr, type Product } from "@/lib/products";
import { useSavedReady, type CartItem } from "@/lib/store";
import { minSubtotalMessage, promoDiscount } from "@/lib/promo";
import { paymentMethods, shippingOptions, updateCheckout, useCheckout, type Address, type Contact, type PaymentId, type ShippingId } from "./checkout-store";
import styles from "./cart.module.css";

export type Line = CartItem & { product: Product };

/** `find` comes from useCatalog() in the calling component. */
export function toLines(items: CartItem[], find: (id: string) => Product | undefined): Line[] {
  return items.flatMap((item) => {
    const product = find(item.productId);
    return product ? [{ ...item, product }] : [];
  });
}

export function subtotalOf(lines: Line[]) {
  return lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
}

export function CartShell({ crumbs, children }: Readonly<{ crumbs: { label: string; href?: string }[]; children: ReactNode }>) {
  return (
    <div className={shared.page}>
      <Navbar variant="light" />
      <main className={styles.main}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          {crumbs.map((crumb, index) => (
            <Fragment key={crumb.label}>
              {index > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
            </Fragment>
          ))}
        </nav>
        <div className={styles.columns}>{children}</div>
      </main>
      <Footer />
    </div>
  );
}

export function Price({ value, size = "large" }: Readonly<{ value: number; size?: "large" | "small" }>) {
  return <span className={size === "large" ? styles.priceLarge : styles.priceSmall}>IDR {formatIdr(value)}</span>;
}

export function PageTitle({ title, subtitle }: Readonly<{ title: string; subtitle: string }>) {
  return (
    <div className={styles.titleBlock}>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}

/** Promo code field, or the applied code with a way to remove it. The code is kept across checkout steps. */
function PromoField({ subtotal }: Readonly<{ subtotal: number }>) {
  const { promo } = useCheckout();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  if (promo) {
    return (
      <div className={styles.promo}>
        <output className={styles.promoApplied}>Kode <strong>{promo.code}</strong> dipakai</output>
        <button type="button" className={styles.promoRemove} aria-label={`Hapus kode ${promo.code}`} onClick={() => updateCheckout({ promo: undefined })}>Hapus</button>
        {subtotal < promo.minSubtotal && <p className={styles.promoMessage}>{minSubtotalMessage(promo.minSubtotal)}</p>}
      </div>
    );
  }

  return (
    <form className={styles.promo} onSubmit={async (event) => {
      event.preventDefault();
      if (!code.trim()) return setError("Masukkan kode promo.");
      setChecking(true);
      setError("");
      const response = await fetch("/api/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      }).catch(() => null);
      const body = await response?.json().catch(() => null);
      setChecking(false);
      if (response?.ok && body?.promo) {
        setCode("");
        updateCheckout({ promo: body.promo });
      } else {
        setError(body?.error ?? "Kode promo gagal dicek. Coba lagi.");
      }
    }}>
      <label htmlFor="promo-code">Kode Promo</label>
      <input id="promo-code" autoComplete="off" autoCapitalize="characters" value={code}
        onChange={(event) => { setCode(event.target.value); setError(""); }} />
      <button type="submit" className={styles.primaryButton} disabled={checking}>{checking ? "Mengecek..." : "Pakai Kode"}</button>
      {error && <p className={styles.promoMessage} role="alert">{error}</p>}
    </form>
  );
}

/** Shipping line of the summary: not chosen yet, free, or its price. */
function shippingText(shipping: string, cost: number) {
  if (shipping === "pending") return "Dihitung saat checkout";
  return cost ? `IDR ${formatIdr(cost)}` : "Gratis";
}

/**
 * Right-hand "Ringkasan Pemesanan" column. Item list and promo field appear from the checkout
 * steps on. `placedPromo` is the discount of an order that has already been placed.
 */
export function OrderSummary({
  lines,
  shipping,
  placedPromo,
  showItems = true,
  showPromo = true,
  totalLabel = "Total",
  action,
}: Readonly<{
  lines: Line[];
  shipping: ShippingId | "pending";
  placedPromo?: { code: string; discount: number };
  showItems?: boolean;
  showPromo?: boolean;
  totalLabel?: string;
  action?: ReactNode;
}>) {
  const checkout = useCheckout();
  const subtotal = subtotalOf(lines);
  const applied = showPromo && checkout.promo ? { code: checkout.promo.code, discount: promoDiscount(checkout.promo, subtotal) } : undefined;
  const promo = placedPromo ?? applied;
  const discount = promo?.discount ?? 0;
  const shippingCost = shipping === "pending" ? 0 : shippingOptions[shipping].cost;

  return (
    <aside className={styles.summary} aria-labelledby="summary-heading">
      <h2 id="summary-heading">Ringkasan Pemesanan</h2>
      {showItems && (
        <ul className={styles.summaryItems}>
          {lines.map((line) => (
            <li key={`${line.productId}-${line.size}`}>
              <div className={styles.summaryThumb}>
                <div className={shared.crop}>
                  <Image src={line.product.image} alt="" fill sizes="65px" />
                </div>
              </div>
              <div className={styles.itemInfo}>
                <h3 className={styles.itemNameSmall}>{line.product.name}</h3>
                <p className={styles.prices}>
                  <Price value={line.product.price} size="small" />
                  <OldPrice product={line.product} />
                </p>
                <p className={styles.variant}>Ukuran {line.size} - Jumlah {line.quantity}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {showPromo && <PromoField subtotal={subtotal} />}
      <dl className={styles.totals}>
        <div>
          <dt>Subtotal</dt>
          <dd><strong>IDR {formatIdr(subtotal)}</strong></dd>
        </div>
        {promo && discount > 0 && (
          <div>
            <dt>Promo {promo.code}</dt>
            <dd>-IDR {formatIdr(discount)}</dd>
          </div>
        )}
        <div>
          <dt>Pengiriman</dt>
          <dd className={shipping !== "pending" && shippingCost === 0 ? styles.upper : undefined}>
            {shippingText(shipping, shippingCost)}
          </dd>
        </div>
        <div className={styles.totalRow}>
          <dt>{totalLabel}</dt>
          <dd>
            <strong>IDR {formatIdr(subtotal - discount + shippingCost)}</strong>
            <small>Harga sudah termasuk pajak</small>
          </dd>
        </div>
      </dl>
      {action}
    </aside>
  );
}

export function StepHeader({ title, editHref, active = false }: Readonly<{ title: string; editHref?: string; active?: boolean }>) {
  return (
    <div className={styles.stepHeader}>
      <h2>{title}</h2>
      {editHref && !active ? <Link href={editHref} className={styles.editLink}>Edit</Link> : <span className={styles.editMuted}>Edit</span>}
    </div>
  );
}

export function DetailList({ rows }: Readonly<{ rows: [string, string][] }>) {
  return (
    <dl className={styles.details}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function contactRows(contact: Contact): [string, string][] {
  return [
    ["Nama Customer", contact.name],
    ["Email", contact.email],
    ["Nomor Telepon/WhatsApp", contact.phone],
  ];
}

export function addressRows(address: Address): [string, string][] {
  return [
    ["Alamat Lengkap", address.street],
    ["Provinsi", address.province],
    ["Kota/Kabupaten", address.city],
    ["Kecamatan", address.district],
    ["Kode Pos", address.postalCode],
    ["Catatan untuk Kurir", address.note],
  ];
}

export function ShippingCard({ id, selected, onSelect, wide = false }: Readonly<{ id: ShippingId; selected?: boolean; onSelect?: () => void; wide?: boolean }>) {
  const option = shippingOptions[id];
  const content = (
    <>
      <span className={styles.shippingLabel}>{option.label}</span>
      <span className={styles.shippingEta}>{option.eta}</span>
      <span className={styles.shippingCost}>{option.cost ? `IDR ${formatIdr(option.cost)}` : "Gratis"}</span>
    </>
  );
  const style = { background: option.theme };
  if (!onSelect) return <div className={`${styles.shippingCard} ${wide ? styles.shippingWide : ""}`} style={style}>{content}</div>;
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className={styles.shippingCard} style={style}>
      {content}
    </button>
  );
}

export function PaymentLogo({ id }: Readonly<{ id: PaymentId }>) {
  const method = paymentMethods.find((m) => m.id === id)!;
  return (
    <span className={styles.paymentTile} style={{ background: method.background }}>
      <span className={styles.paymentLogo} style={{ width: method.width, height: method.height }}>
        <Image src={`/payment/${id}.png`} alt={method.label} fill sizes="91px" className={method.crop ? styles[`crop_${method.crop}`] : undefined} />
      </span>
    </span>
  );
}

export function EmptyCart() {
  const ready = useSavedReady();
  if (!ready) return <p aria-busy="true">Memuat cart...</p>;
  return (
    <div className={styles.empty}>
      <p>Cart Anda masih kosong.</p>
      <Link href="/produk" className={styles.primaryButton}>Mulai Belanja</Link>
    </div>
  );
}
