import Link from "next/link";
import { Fragment } from "react";
import Image from "next/image";
import { OldPrice } from "../components/OldPrice";
import shared from "../components/shared.module.css";
import type { Address } from "@/lib/orders";
import { formatIdr, type Product } from "@/lib/products";
import styles from "../account.module.css";

/** `unitPrice` is what the customer paid; the product's own price may have changed since. */
export function OrderItem({ product, size, quantity, unitPrice }: Readonly<{ product: Product; size: string; quantity: number; unitPrice: number }>) {
  return (
    <div className={styles.orderItem}>
      <div className={styles.thumb}>
        <div className={shared.crop}>
          <Image src={product.image} alt="" fill sizes="65px" />
        </div>
      </div>
      <div className={styles.orderItemText}>
        <h3>{product.name}</h3>
        <p className={styles.itemPrices}>
          <span>IDR {formatIdr(unitPrice)}</span>
          <OldPrice product={{ price: unitPrice, oldPrice: product.oldPrice }} />
        </p>
        <p className={styles.itemMeta}>Ukuran {size} - Jumlah {quantity}</p>
      </div>
    </div>
  );
}

export function Breadcrumb({ trail }: Readonly<{ trail: { label: string; href?: string }[] }>) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      {trail.map((crumb, index) => (
        <Fragment key={crumb.label}>
          {index > 0 && <span aria-hidden="true">/</span>}
          {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
        </Fragment>
      ))}
    </nav>
  );
}

export function AddressList({ address }: Readonly<{ address: Address }>) {
  const rows = [
    ["Alamat Lengkap", address.street], ["Provinsi", address.province], ["Kota/Kabupaten", address.city],
    ["Kecamatan", address.district], ["Kode Pos", address.postalCode], ["Catatan untuk Kurir", address.note || "-"],
  ];
  return (
    <dl className={styles.details}>
      {rows.map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}
    </dl>
  );
}
