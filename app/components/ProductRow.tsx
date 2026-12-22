"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./shared.module.css";

/**
 * Product row. On tablet and phone the CSS shows only the first row of cards; cards that
 * wrap below it are hidden visually, so they're made `inert` here too (no Tab stop, not
 * read by screen readers). Re-checked whenever the row's width changes.
 */
export default function ProductRow({ children }: Readonly<{ children: ReactNode }>) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const update = () => {
      const items = [...list.children] as HTMLElement[];
      const top = items[0]?.offsetTop ?? 0;
      for (const item of items) item.inert = item.offsetTop > top;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return <ul ref={ref} className={styles.productRow}>{children}</ul>;
}
