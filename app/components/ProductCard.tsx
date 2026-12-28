import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatIdr, productHref, type Product } from "@/lib/products";
import { OldPrice } from "./OldPrice";
import styles from "./shared.module.css";
import WishToggle from "./WishToggle";

// `actions` renders below the card (e.g. the wishlist page's "Tambah ke Cart").
export default function ProductCard({ product, actions }: Readonly<{ product: Product; actions?: ReactNode }>) {
  return (
    <li className={styles.product}>
      <Link href={productHref(product)}>
        <div className={styles.productImage}>
          <div className={styles.crop}>
            <Image src={product.image} alt="" fill sizes="148px" />
          </div>
        </div>
        <div className={styles.productName}>
          <p>{product.brand} / {product.gender}</p>
          <h3>{product.name}</h3>
        </div>
        <div className={styles.productPrices}>
          <p>IDR {formatIdr(product.price)}</p>
          <OldPrice product={product} />
        </div>
      </Link>
      {/* Sibling of the link (not inside it) so clicking the heart doesn't open the product. */}
      <WishToggle productId={product.id} name={product.name} />
      {actions && <div className={styles.productActions}>{actions}</div>}
    </li>
  );
}
