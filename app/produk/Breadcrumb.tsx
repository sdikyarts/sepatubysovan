import Link from "next/link";
import { Fragment } from "react";
import styles from "./produk.module.css";

export default function Breadcrumb({ items }: Readonly<{ items: { label: string; href?: string }[] }>) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <Fragment key={item.label}>
            {index > 0 && <span aria-hidden="true">/</span>}
            {last ? (
              <span aria-current="page" className={styles.crumbCurrent}>{item.label}</span>
            ) : item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span>{item.label}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
