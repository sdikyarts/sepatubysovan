"use client";

import Image from "next/image";
import Link from "next/link";
import { OldPrice } from "@/app/components/OldPrice";
import shared from "@/app/components/shared.module.css";
import { productHref } from "@/lib/products";
import { useCart } from "@/lib/store";
import { useHydrated } from "./checkout-store";
import { CartShell, EmptyCart, OrderSummary, PageTitle, Price, toLines } from "./components";
import styles from "./cart.module.css";
import { useCatalog } from "@/app/components/CatalogProvider";

export default function CartPage() {
  const catalog = useCatalog();
  const cart = useCart();
  const hydrated = useHydrated();
  const lines = toLines(cart.items, catalog.find);

  return (
    <CartShell crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]}>
      <section className={styles.left}>
        <PageTitle title="Cart Saya" subtitle="Pengiriman reguler gratis untuk semua pesanan" />
        {hydrated && !lines.length ? <EmptyCart /> : (
          <ul className={styles.cartItems}>
            {lines.map((line) => (
              <li key={`${line.productId}-${line.size}`} className={styles.cartItem}>
                <Link href={productHref(line.product)} className={styles.cartThumb}>
                  <div className={shared.crop}>
                    <Image src={line.product.image} alt={line.product.name} fill sizes="130px" />
                  </div>
                </Link>
                <div className={styles.cartItemBody}>
                  <div className={styles.itemInfo}>
                    <h2 className={styles.itemName}><Link href={productHref(line.product)}>{line.product.name}</Link></h2>
                    <p className={styles.prices}>
                      <Price value={line.product.price} />
                      <OldPrice product={line.product} />
                    </p>
                    <p className={styles.variant}>Ukuran {line.size}</p>
                  </div>
                  <div className={styles.cartControls}>
                    <div className={styles.quantity}>
                      <button type="button" aria-label="Kurangi jumlah" disabled={line.quantity <= 1} onClick={() => cart.setQuantity(line.productId, line.size, line.quantity - 1)}>
                        <Image src="/cart/minus-active.svg" width={40} height={40} alt="" />
                      </button>
                      <output aria-label="Jumlah">{line.quantity}</output>
                      <button type="button" aria-label="Tambah jumlah" onClick={() => cart.setQuantity(line.productId, line.size, line.quantity + 1)}>
                        <Image src="/cart/plus.svg" width={40} height={40} alt="" />
                      </button>
                    </div>
                    <button type="button" aria-label={`Hapus ${line.product.name}`} onClick={() => cart.remove(line.productId, line.size)}>
                      <Image src="/cart/remove.svg" width={40} height={40} alt="" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <OrderSummary
        lines={lines}
        shipping="pending"
        showItems={false}
        showPromo={false}
        action={
          <div className={styles.actionStack}>
            {lines.length ? (
              <Link href="/cart/checkout/detail" className={styles.primaryButton}>Checkout</Link>
            ) : (
              <button type="button" className={styles.primaryButton} disabled>Checkout</button>
            )}
            <p className={styles.note}>Checkout prototipe, tidak ada pembayaran asli</p>
          </div>
        }
      />
    </CartShell>
  );
}
