"use client";

import Link from "next/link";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import ProductCard from "../components/ProductCard";
import shared from "../components/shared.module.css";
import { useCatalog } from "../components/CatalogProvider";
import { useCart, useSavedReady, useWishlist } from "@/lib/store";
import { Breadcrumb } from "../profil/ui";
import styles from "../account.module.css";

export default function WishlistPage() {
  const wishlist = useWishlist();
  const cart = useCart();
  const ready = useSavedReady();
  const catalog = useCatalog();
  // Hidden products drop off the page; they stay saved and come back if shown again.
  const items = wishlist.ids.flatMap((id) => catalog.visible.filter((p) => p.id === id));

  return (
    <div className={shared.page}>
      <Navbar />
      <main className={styles.content}>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />
        <div className={styles.wishlistTitle}>
          <h1>Wishlist Saya</h1>
          {(ready || items.length > 0) && <span>({items.length} Produk)</span>}
        </div>
        {!items.length && !ready && <p aria-busy="true">Memuat wishlist...</p>}
        {items.length > 0 && (
          <ul className={styles.wishlistGrid}>
            {items.map((product) => (
              <ProductCard key={product.id} product={product} actions={
                <button type="button" className={styles.primary} onClick={() => cart.add(product.id, product.sizes.find((size) => !product.soldOut?.includes(size)) ?? product.sizes[0])}>
                  Tambah ke Cart
                </button>
              } />
            ))}
          </ul>
        )}
        {!items.length && ready && (
          <div className={styles.empty}>
            <p>Belum ada produk di wishlist Anda.</p>
            <Link href="/produk" className={styles.primary}>Cari Sepatu</Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
