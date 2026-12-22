import { Suspense } from "react";
import { OrdersList } from "./list";
import styles from "../admin.module.css";

export default function AdminOrdersPage() {
  return (
    <>
      <header className={styles.header}>
        <h1>Pesanan</h1>
        <p>Semua pesanan customer, terbaru di atas.</p>
      </header>
      {/* The list reads its filter and search from the URL, so it renders inside Suspense. */}
      <Suspense fallback={<p className={styles.state}>Memuat pesanan...</p>}>
        <OrdersList />
      </Suspense>
    </>
  );
}
