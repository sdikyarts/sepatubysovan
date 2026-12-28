"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { PaymentLogo } from "@/app/cart/components";
import type { PaymentId } from "@/app/cart/checkout-store";
import { formatIdr, productHref, type Product } from "@/lib/products";
import { useCatalog } from "../components/CatalogProvider";
import { statusNote } from "@/lib/order-flow";
import type { Order, OrderStatus } from "@/lib/orders";
import { OrderItem } from "./ui";
import styles from "../account.module.css";

// The signed-in customer's own orders, from Postgres via /api/orders. A new account has none.


const shippingLabel = { reguler: ["Reguler", "2-4 Hari Kerja"], express: ["Express", "1-2 Hari Kerja"], pickup: ["Pick-Up (Semarang)", "Offline di Toko Semarang"] } as const;

const jakarta = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...options }).format(new Date(iso));
const orderDate = (iso: string) => jakarta(iso, { day: "numeric", month: "long", year: "numeric" });
const orderDateTime = (iso: string) => `${orderDate(iso)}, ${jakarta(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":")} WIB`;

function lines(order: Order, find: (id: string) => Product | undefined) {
  return order.items.flatMap((item) => {
    const product = find(item.productId);
    return product ? [{ ...item, product }] : [];
  });
}

// Selesai: navy; Dibatalkan: grey; anything still in progress: magenta.
function statusClass(status: OrderStatus) {
  if (status === "Selesai") return styles.statusDone;
  if (status === "Dibatalkan") return styles.statusCancelled;
  return styles.statusProcessing;
}

export function useOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders))
      .catch(() => setOrders([])); // offline: same as no orders, instead of loading forever
  }, []);
  return orders; // null while loading
}

function NoOrders() {
  return (
    <div className={styles.empty}>
      <p>Belum ada pesanan.</p>
      <Link href="/produk" className={styles.primary}>Mulai Belanja</Link>
    </div>
  );
}

/** Profile page sidebar: latest 3 orders. */
export function OrdersSummary() {
  const orders = useOrders();
  const catalog = useCatalog();
  if (!orders) return null;
  if (!orders.length) return <NoOrders />;
  return (
    <>
      <ul className={styles.summaryList}>
        {orders.slice(0, 3).map((order, index) => (
          <li key={order.id} className={styles.block}>
            {index > 0 && <hr className={styles.divider} />}
            <div className={styles.summaryRow}>
              <div>
                <Link href={`/profil/riwayat-pesanan/${order.id}`}>{order.id}</Link>
                <span className={`${styles.summaryStatus} ${statusClass(order.status)}`}>{order.status}</span>
              </div>
              <div>
                <span className={styles.summaryMeta}>{orderDate(order.createdAt)} · {lines(order, catalog.find).length} produk</span>
                <span className={styles.summaryTotal}>IDR {formatIdr(order.total)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Link href="/profil/riwayat-pesanan" className={styles.primary}>Lihat Semua Pesanan</Link>
    </>
  );
}

/** Profile page: shipping address from the latest delivered-to-address order. */
export function LatestAddress() {
  const orders = useOrders();
  if (!orders) return null;
  const address = orders.find((o) => o.address)?.address;
  if (!address) return <p className={styles.empty}>Belum ada alamat. Alamat tersimpan setelah pesanan pertama Anda.</p>;
  return <AddressList address={address} />;
}

function AddressList({ address }: Readonly<{ address: NonNullable<Order["address"]> }>) {
  const rows = [
    ["Alamat Lengkap", address.street], ["Provinsi", address.province], ["Kota/Kabupaten", address.city],
    ["Kecamatan", address.district], ["Kode Pos", address.postalCode], ["Catatan untuk Kurir", address.note || "-"],
  ];
  return (
    <dl className={styles.details}>
      {rows.map(([label, value]) => [<dt key={`${label}-t`}>{label}</dt>, <dd key={`${label}-d`}>{value}</dd>])}
    </dl>
  );
}

/** Riwayat Pesanan page. */
export function OrderHistory() {
  const orders = useOrders();
  const catalog = useCatalog();
  return (
    <div className={styles.orders}>
      <div className={styles.heading}>
        <h1>Riwayat Pesanan</h1>
        <p>Semua pesanan Anda di sepatubysovan ({orders?.length ?? 0} pesanan)</p>
      </div>
      {orders && !orders.length && <NoOrders />}
      {orders?.map((order, index) => (
        <Fragment key={order.id}>
          {index > 0 && <hr className={styles.divider} />}
          <section className={styles.block} aria-labelledby={`order-${order.id}`}>
            <div className={styles.blockHeader}>
              <h2 id={`order-${order.id}`}>{order.id}</h2>
              <Link href={`/profil/riwayat-pesanan/${order.id}`} className={styles.link}>Lihat Detail</Link>
            </div>
            <div className={styles.orderBody}>
              <dl className={styles.details}>
                <dt>Tanggal Pesanan</dt><dd>{orderDateTime(order.createdAt)}</dd>
                <dt>Status</dt><dd className={statusClass(order.status)}>{order.status}</dd>
                <dt>Total Dibayar</dt><dd className={styles.totalColor}>IDR {formatIdr(order.total)}</dd>
              </dl>
              <div className={styles.orderItems}>
                {lines(order, catalog.find).map((line) => <OrderItem key={`${line.productId}-${line.size}`} {...line} />)}
              </div>
            </div>
          </section>
        </Fragment>
      ))}
    </div>
  );
}

/** Detail Pesanan page body. `missing` renders when the order doesn't exist or isn't the user's. */
export function OrderDetail({ orderId }: Readonly<{ orderId: string }>) {
  const catalog = useCatalog();
  const [state, setState] = useState<{ order: Order | null; loaded: boolean }>({ order: null, loaded: false });
  useEffect(() => {
    fetch(`/api/orders/${encodeURIComponent(orderId)}`)
      .then((r) => (r.ok ? r.json() : { order: null }))
      .then((d) => setState({ order: d.order, loaded: true }))
      .catch(() => setState({ order: null, loaded: true })); // offline: show the not-found state
  }, [orderId]);

  if (!state.loaded) return null;
  const order = state.order;
  if (!order) {
    return (
      <div className={styles.main}>
        <div className={styles.heading}>
          <h1>Pesanan Tidak Ditemukan</h1>
          <p>Nomor pesanan {orderId} tidak ada di akun Anda.</p>
        </div>
        <Link href="/profil/riwayat-pesanan" className={styles.secondary}>Kembali ke Riwayat Pesanan</Link>
      </div>
    );
  }

  const orderLines = lines(order, catalog.find);
  const subtotal = order.total - order.shippingCost + order.discount;
  const [shipName, shipEta] = shippingLabel[order.shipping];
  return (
    <div className={styles.columns}>
      <div className={styles.main}>
        <div className={styles.heading}>
          <h1>Detail Pesanan</h1>
          <p>Nomor pesanan {order.id}</p>
        </div>
        <div className={styles.statusBanner}>
          <div>
            <strong>{order.status}</strong>
            <p>{statusNote(order.status, order.shipping)}</p>
          </div>
          <span className={styles.bannerTag}>{order.status === "Dibatalkan" ? "Dibatalkan" : "Lunas"}</span>
        </div>

        <section className={styles.block}>
          <div className={styles.blockHeader}><h2>1. Detail Pesanan</h2></div>
          <dl className={styles.details}>
            <dt>Nomor Pesanan</dt><dd>{order.id}</dd>
            <dt>Tanggal Pembayaran</dt><dd>{orderDateTime(order.createdAt)}</dd>
            <dt>Status Pesanan</dt><dd className={statusClass(order.status)}>{order.status}</dd>
            {order.courier && <><dt>Kurir</dt><dd>{order.courier}</dd><dt>Nomor Resi</dt><dd>{order.trackingNumber}</dd></>}
          </dl>
        </section>

        <section className={styles.block}>
          <div className={styles.blockHeader}><h2>2. Detail Kontak</h2></div>
          <dl className={styles.details}>
            <dt>Nama Customer</dt><dd>{order.contact.name}</dd>
            <dt>Email</dt><dd>{order.contact.email}</dd>
            <dt>Nomor Telepon/WhatsApp</dt><dd>{order.contact.phone}</dd>
          </dl>
        </section>

        <section className={styles.block}>
          <div className={styles.blockHeader}><h2>3. Tipe Pengiriman dan Alamat Pengiriman</h2></div>
          <h3 className={styles.subheading}>Tipe Pengiriman</h3>
          <div className={styles.shippingCard}>
            <div>
              <strong>{shipName}</strong>
              <p>{shipEta}</p>
            </div>
            <span className={styles.bannerTag}>{order.shippingCost ? `IDR ${formatIdr(order.shippingCost)}` : "Gratis"}</span>
          </div>
          {order.address && (
            <>
              <h3 className={`${styles.subheading} ${styles.spaced}`}>Alamat Pengiriman</h3>
              <AddressList address={order.address} />
            </>
          )}
        </section>

        <section className={styles.block}>
          <div className={styles.blockHeader}><h2>4. Metode Pembayaran</h2></div>
          <h3 className={`${styles.subheading} ${styles.statusProcessing}`}>Dibayar dengan</h3>
          <PaymentLogo id={order.payment as PaymentId} />
        </section>

        <div className={styles.actions}>
          {orderLines[0] && <Link href={productHref(orderLines[0].product)} className={styles.primary}>Beli Lagi</Link>}
          <Link href="/profil/riwayat-pesanan" className={styles.secondary}>Kembali ke Riwayat Pesanan</Link>
        </div>
      </div>

      <aside className={styles.aside}>
        <h2>Ringkasan Pemesanan</h2>
        <div className={`${styles.orderItems} ${styles.summaryItems}`}>
          {orderLines.map((line) => <OrderItem key={`${line.productId}-${line.size}`} {...line} />)}
        </div>
        <div className={styles.totals}>
          <dl className={styles.totalsRows}>
            <div className={styles.totalsRow}><dt>Subtotal</dt><dd>IDR {formatIdr(subtotal)}</dd></div>
            {order.promoCode && <div className={styles.totalsRow}><dt>Promo {order.promoCode}</dt><dd>-IDR {formatIdr(order.discount)}</dd></div>}
            <div className={styles.totalsRow}><dt>Pengiriman</dt><dd className={styles.light}>{order.shippingCost ? `IDR ${formatIdr(order.shippingCost)}` : "GRATIS"}</dd></div>
          </dl>
          <dl className={`${styles.totalsRow} ${styles.grandTotal}`}>
            <dt>Total Dibayar</dt>
            <dd>
              <strong>IDR {formatIdr(order.total)}</strong>
              <small>Harga sudah termasuk pajak</small>
            </dd>
          </dl>
        </div>
      </aside>
    </div>
  );
}
