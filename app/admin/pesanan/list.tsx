"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { AdminOrderRow } from "@/lib/admin-orders";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-flow";
import { formatIdr } from "@/lib/products";
import { SHIPPING_LABEL, formatDate, formatTime, statusTone } from "./format";
import styles from "../admin.module.css";

type Data = { orders: AdminOrderRow[]; counts: Record<OrderStatus, number> };

/** Message for an empty order list: names the search or status filter that matched nothing. */
function emptyOrdersText(q: string, status: string) {
  if (q) return `Tidak ada pesanan yang cocok dengan "${q}".`;
  if (status) return `Tidak ada pesanan berstatus ${status}.`;
  return "Belum ada pesanan.";
}

export function OrdersList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const q = searchParams.get("q") ?? "";

  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState(q);

  const load = useCallback(async () => {
    setError(false);
    setData(null);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (q) params.set("q", q);
      const response = await fetch(`/api/admin/orders?${params}`);
      if (!response.ok) throw new Error(String(response.status));
      setData(await response.json());
    } catch {
      setError(true);
    }
  }, [status, q]);

  useEffect(() => {
    void load();
  }, [load]);

  // Filter and search live in the URL so "back" from an order keeps the view.
  const setParams = (next: { status?: string; q?: string }) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(params.size ? `${pathname}?${params}` : pathname);
  };

  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : null;

  return (
    <>
      <div className={styles.toolbar}>
        <fieldset className={styles.tabs} aria-label="Filter status">
          <button type="button" aria-pressed={!status} onClick={() => setParams({ status: "" })}>
            Semua {total !== null && <span>{total}</span>}
          </button>
          {ORDER_STATUSES.map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setParams({ status: s })}>
              {s} {data && <span>{data.counts[s]}</span>}
            </button>
          ))}
        </fieldset>
        <form
          className={styles.search}
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setParams({ q: query.trim() });
          }}
        >
          <label htmlFor="order-search" className={styles.searchLabel}>Cari pesanan</label>
          <input
            id="order-search"
            type="search"
            value={query}
            placeholder="No. pesanan, nama, atau email"
            onChange={(event) => {
              setQuery(event.target.value);
              if (!event.target.value) setParams({ q: "" });
            }}
          />
          <button type="submit" className={styles.button}>Cari</button>
        </form>
      </div>

      <OrdersResults
        data={data}
        error={error}
        q={q}
        status={status}
        onRetry={() => void load()}
        onShowAll={() => { setQuery(""); setParams({ q: "", status: "" }); }}
      />
    </>
  );
}

/** Below the toolbar: load error, loading, empty list, or the orders table. */
function OrdersResults({ data, error, q, status, onRetry, onShowAll }: Readonly<{
  data: Data | null;
  error: boolean;
  q: string;
  status: string;
  onRetry: () => void;
  onShowAll: () => void;
}>) {
  if (error) {
    return (
      <div className={styles.state} role="alert">
        <p className={styles.error}>Pesanan gagal dimuat.</p>
        <button type="button" className={styles.button} onClick={onRetry}>Coba lagi</button>
      </div>
    );
  }
  if (!data) return <p className={styles.state} aria-busy="true">Memuat pesanan...</p>;
  if (!data.orders.length) {
    return (
      <div className={styles.state}>
        <p>{emptyOrdersText(q, status)}</p>
        {(q || status) && (
          <button type="button" className={styles.buttonSecondary} onClick={onShowAll}>
            Tampilkan semua pesanan
          </button>
        )}
      </div>
    );
  }
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">No. Pesanan</th>
          <th scope="col">Tanggal</th>
          <th scope="col">Customer</th>
          <th scope="col">Pengiriman</th>
          <th scope="col" className={styles.number}>Barang</th>
          <th scope="col" className={styles.number}>Total</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {data.orders.map((order) => (
          <tr key={order.id}>
            <td><Link href={`/admin/pesanan/${order.id}`} className={styles.tableLink}>{order.id}</Link></td>
            <td>{formatDate(order.createdAt)}<span className={styles.sub}>{formatTime(order.createdAt)}</span></td>
            <td>{order.customerName}<span className={styles.sub}>{order.customerEmail}</span></td>
            <td>{SHIPPING_LABEL[order.shipping]}</td>
            <td className={styles.number}>{order.itemCount}</td>
            <td className={styles.number}>IDR {formatIdr(order.total)}</td>
            <td><span className={styles.status} data-tone={statusTone(order.status)}>{order.status}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
