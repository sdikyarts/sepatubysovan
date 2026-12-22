"use client";

import ProductRow from "@/app/components/ProductRow";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import Footer from "@/app/components/Footer";
import Navbar from "@/app/components/Navbar";
import ProductCard from "@/app/components/ProductCard";
import shared from "@/app/components/shared.module.css";
import { formatIdr, type Product } from "@/lib/products";
import { useCart, useWishlist } from "@/lib/store";
import Breadcrumb from "../../../Breadcrumb";
import styles from "../../../produk.module.css";

/** Renders "_word_" spans as italics, matching the design's Bold Italic runs. */
function withItalics(text: string) {
  let offset = 0; // each part's position in the text: a stable key for this static string
  return text.split(/(_[^_]+_)/).map((part) => {
    const start = offset;
    offset += part.length;
    return part.startsWith("_") ? <em key={start}>{part.slice(1, -1)}</em> : part;
  });
}

// Detail Barang and Pengiriman dan Pengembalian start collapsed.
function Accordion({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.accordion}>
      <button type="button" className={styles.filterToggle} aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <Image src="/produk/chevron.svg" width={10.574} height={18} alt="" className={styles.chevron} />
      </button>
      <div className={styles.panel} data-open={open} inert={!open}>
        <div className={styles.panelInner}>{children}</div>
      </div>
    </div>
  );
}

export default function ProductDetail({ product, related, more }: Readonly<{ product: Product; related: Product[]; more: Product[] }>) {
  const cart = useCart();
  const wishlist = useWishlist();
  // Preselect the first size that isn't sold out.
  const [size, setSize] = useState(product.sizes.find((s) => !product.soldOut?.includes(s)) ?? "");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const gallery = product.images;
  const wished = wishlist.has(product.id);

  return (
    <div className={shared.page}>
      <Navbar variant="light" />
      <main className={styles.main}>
        <Breadcrumb items={[
          { label: "Home", href: "/" },
          { label: "Produk", href: "/produk" },
          { label: product.brand, href: `/produk?q=${encodeURIComponent(product.brand)}` },
          { label: product.gender, href: `/produk/${product.gender.toLowerCase()}` },
          { label: product.name },
        ]} />

        <div className={styles.detail}>
          <div className={styles.gallery}>
            <div className={styles.mainImage}>
              <div className={shared.crop}>
                <Image src={gallery[activeImage]} alt={product.name} fill sizes="460px" priority />
              </div>
            </div>
            {gallery.length > 1 && (
            <div className={styles.thumbs}>
              {gallery.map((src, i) => (
                <button key={src} type="button" className={styles.thumb} data-active={i === activeImage}
                  aria-label={`Gambar ${i + 1}`} aria-pressed={i === activeImage} onClick={() => setActiveImage(i)}>
                  <div className={shared.crop}>
                    <Image src={src} alt="" fill sizes="86px" />
                  </div>
                </button>
              ))}
            </div>
            )}
          </div>

          <div className={styles.info}>
            <div className={styles.buyBox}>
              <div>
                <h1 className={styles.productTitle}>{product.name}</h1>
                <p className={styles.priceRow}>
                  <span>IDR {formatIdr(product.price)}</span>
                  <del>IDR {formatIdr(product.oldPrice)}</del>
                </p>
              </div>

              <fieldset className={styles.field}>
                <legend>Pilih Ukuran (EU)</legend>
                <div className={styles.sizes}>
                  {product.sizes.map((s) => {
                    const soldOut = product.soldOut?.includes(s);
                    return (
                      <button key={s} type="button" className={styles.size} data-selected={s === size}
                        disabled={soldOut} aria-pressed={s === size} title={soldOut ? "Stok habis" : undefined}
                        onClick={() => { setSize(s); setAdded(false); }}>
                        {s}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={styles.field}>
                <legend>Jumlah</legend>
                <div className={styles.quantity}>
                  <button type="button" aria-label="Kurangi jumlah" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>
                    <Image src="/produk/qty-minus-active.svg" width={40} height={40} alt="" />
                  </button>
                  <output aria-live="polite">{quantity}</output>
                  <button type="button" aria-label="Tambah jumlah" onClick={() => setQuantity(quantity + 1)}>
                    <Image src="/produk/qty-plus.svg" width={40} height={40} alt="" />
                  </button>
                </div>
              </fieldset>

              <div className={styles.actions}>
                <button type="button" className={styles.addToCart} disabled={!size} onClick={() => {
                  cart.add(product.id, size, quantity);
                  setAdded(true);
                }}>
                  Tambah ke Cart
                </button>
                <button type="button" className={styles.wishButton} data-active={wished} aria-pressed={wished}
                  aria-label={wished ? "Hapus dari wishlist" : "Tambah ke wishlist"} onClick={() => wishlist.toggle(product.id)}>
                  <Image src="/produk/icon-heart.svg" width={19.8} height={18} alt="" />
                </button>
              </div>
              {added && (
                <output className={styles.addedNote}>
                  Ditambahkan ke cart. <Link href="/cart">Lihat cart</Link>
                </output>
              )}
            </div>

            <div className={styles.infoSections}>
              {product.details && (
                <Accordion title="Detail Barang">
                  <dl className={styles.specs}>
                    {product.details.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{withItalics(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </Accordion>
              )}
              <Accordion title="Pengiriman dan Pengembalian">
                <ul className={styles.policies}>
                  <li>
                    <Image src="/produk/icon-truck.svg" width={28} height={18} alt="" />
                    <p>Pengiriman reguler ke seluruh Indonesia dalam 2–4 hari kerja — gratis untuk pembelanjaan di atas Rp1.000.000. Tersedia layanan ekspres (1–2 hari) atau pengambilan langsung di toko Semarang.</p>
                  </li>
                  <li>
                    <Image src="/produk/icon-return.svg" width={28} height={20.3368} alt="" />
                    <p>Pengembalian dan penukaran dapat dilakukan dalam waktu 7 hari untuk barang yang belum pernah dipakai dan masih disertai label.</p>
                  </li>
                </ul>
              </Accordion>
            </div>
          </div>
        </div>
      </main>

      {related.length > 0 && (
        <section className={styles.rowSection} aria-labelledby="related-heading">
          <h2 id="related-heading" className={styles.rowTitle} data-accent="related">Produk Terkait</h2>
          <ProductRow>
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </ProductRow>
        </section>
      )}
      {more.length > 0 && (
        <section className={`${styles.rowSection} ${styles.rowSectionLast}`} aria-labelledby="more-heading">
          <div className={styles.rowHeader}>
            <h2 id="more-heading" className={styles.rowTitle}>Lebih Banyak Produk</h2>
            <Link href="/produk" className={styles.rowButton}>Lihat Lebih Banyak</Link>
          </div>
          <ProductRow>
            {more.map((p) => <ProductCard key={p.id} product={p} />)}
          </ProductRow>
        </section>
      )}
      <Footer />
    </div>
  );
}
