"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

/** Orders matching the filter, or null when they can't be loaded. */
async function fetchOrders(status: string, q: string): Promise<Data | null> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  try {
    const response = await fetch(`/api/admin/orders?${params}`);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export function OrdersList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const q = searchParams.get("q") ?? "";

  const [attempt, setAttempt] = useState(0); // raised by "Coba lagi"
  const [result, setResult] = useState<{ request: string; data: Data | null } | null>(null);
  const [query, setQuery] = useState(q);

  // A result only counts for the filter it was loaded for; until that arrives the list is loading.
  const request = JSON.stringify([status, q, attempt]);
  const current = result?.request === request ? result : null;
  const data = current?.data ?? null;
  const error = current !== null && !current.data;

  useEffect(() => {
    let stale = false;
    void fetchOrders(status, q).then((loaded) => {
      if (!stale) setResult({ request, data: loaded });
    });
    return () => {
      stale = true;
    };
  }, [request, status, q]);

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
        onRetry={() => setAttempt((n) => n + 1)}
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
