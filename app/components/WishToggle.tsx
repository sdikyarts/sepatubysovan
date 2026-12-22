"use client";

import Image from "next/image";
import { useWishlist } from "@/lib/store";
import styles from "./shared.module.css";

// Wishlist heart on a product card's image (top-right). Same look as the product page's
// wishlist button; shown on card hover/focus, and always while the product is wishlisted.
export default function WishToggle({ productId, name }: Readonly<{ productId: string; name: string }>) {
  const wishlist = useWishlist();
  const wished = wishlist.has(productId);
  return (
    <button
      type="button"
      className={styles.wishToggle}
      data-active={wished}
      aria-pressed={wished}
      aria-label={wished ? `Hapus ${name} dari wishlist` : `Tambah ${name} ke wishlist`}
      onClick={() => wishlist.toggle(productId)}
    >
      <Image src="/produk/icon-heart.svg" width={15.4} height={14} alt="" />
    </button>
  );
}
