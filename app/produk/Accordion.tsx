"use client";

import Image from "next/image";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./produk.module.css";

const NARROW = "(max-width: 1023px)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const neverChanges = () => () => {};

/**
 * Title that opens and closes its content. "detail" sections (product page) start collapsed.
 * "filter" groups start open on desktop, and collapsed above the results on tablet and mobile
 * (Figma 68:7071 / 68:7539).
 */
export default function Accordion({ title, variant = "detail", children }: Readonly<{ title: string; variant?: "detail" | "filter"; children: ReactNode }>) {
  const filter = variant === "filter";
  const startsOpen = useSyncExternalStore(
    filter ? subscribeNarrow : neverChanges,
    () => filter && !window.matchMedia(NARROW).matches,
    () => filter,
  );
  const [chosen, setChosen] = useState<boolean | null>(null); // null until the visitor clicks
  const open = chosen ?? startsOpen;
  return (
    <div className={filter ? styles.filterGroup : styles.accordion}>
      <button type="button" className={styles.filterToggle} aria-expanded={open} onClick={() => setChosen(!open)}>
        {title}
        <Image src="/produk/chevron.svg" width={10.574} height={18} alt="" className={styles.chevron} />
      </button>
      <div className={styles.panel} data-open={open} inert={!open}>
        <div className={styles.panelInner}>{children}</div>
      </div>
    </div>
  );
}
