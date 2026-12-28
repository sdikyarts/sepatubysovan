"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PaymentLogo } from "@/app/cart/components";
import type { PaymentId } from "@/app/cart/checkout-store";
import type { AdminOrder } from "@/lib/admin-orders";
import { canCancel, nextStatus, needsTracking, type OrderStatus } from "@/lib/order-flow";
import { can, type StaffAccess } from "@/lib/permissions";
import { formatIdr } from "@/lib/products";
import { useCatalog } from "@/app/components/CatalogProvider";
import { SHIPPING_LABEL, formatDateTime, statusTone } from "../format";
import styles from "../../admin.module.css";

// Wording of each forward step's button.
const STEP_LABEL: Partial<Record<OrderStatus, string>> = {
  Dikemas: "Tandai Dikemas",
  Dikirim: "Tandai Dikirim",
  "Siap Diambil": "Tandai Siap Diambil",
  Selesai: "Tandai Selesai",
};

type Loaded = { order: AdminOrder; access: StaffAccess } | "missing" | "failed";

async function fetchOrder(id: string): Promise<Loaded> {
  try {
    const [orderResponse, meResponse] = await Promise.all([fetch(`/api/admin/orders/${encodeURIComponent(id)}`), fetch("/api/admin/me")]);
    if (orderResponse.status === 404) return "missing";
    if (!orderResponse.ok || !meResponse.ok) return "failed";
    return { order: (await orderResponse.json()).order, access: (await meResponse.json()).access };
  } catch {
    return "failed";
  }
}

export function OrderDetail({ id }: Readonly<{ id: string }>) {
  const router = useRouter();
  const catalog = useCatalog();
  const [attempt, setAttempt] = useState(0); // raised by "Coba lagi"
  const [result, setResult] = useState<{ request: string; loaded: Loaded } | null>(null);

  // A result only counts for the order it was loaded for; until that arrives the page is loading.
  const request = `${id}#${attempt}`;
  const loaded = result?.request === request ? result.loaded : null;

  useEffect(() => {
    let stale = false;
    void fetchOrder(id).then((next) => {
      if (!stale) setResult({ request, loaded: next });
    });
    return () => {
      stale = true;
    };
  }, [request, id]);

  const back = <Link href="/admin/pesanan" className={styles.back}>Kembali ke daftar pesanan</Link>;

  if (loaded === "missing") {
    return (
      <div className={styles.state}>
        {back}
        <p>Pesanan {id} tidak ditemukan.</p>
      </div>
    );
  }
  if (loaded === "failed") {
    return (
      <div className={styles.state} role="alert">
        {back}
        <p className={styles.error}>Pesanan gagal dimuat.</p>
        <button type="button" className={styles.button} onClick={() => setAttempt((n) => n + 1)}>Coba lagi</button>
      </div>
    );
  }
  if (!loaded) return <p className={styles.state} aria-busy="true">Memuat pesanan...</p>;

  const { order, access } = loaded;
  const lines = order.items.map((item) => ({ ...item, product: catalog.find(item.productId) }));
  const subtotal = order.total - order.shippingCost + order.discount;
  // After a change, refresh server parts too (the sidebar "needs action" count).
  const onChanged = (next: AdminOrder) => {
    setResult({ request, loaded: { order: next, access } });
    router.refresh();
  };

  return (
    <div className={styles.stack}>
      {back}
      <div className={styles.headline}>
        <h1>{order.id}</h1>
        <span className={styles.status} data-tone={statusTone(order.status)}>{order.status}</span>
      </div>

      <div className={styles.detail}>
        <div className={styles.stack}>
          <section className={styles.panel} aria-labelledby="barang">
            <h2 id="barang">Barang</h2>
            <ul className={styles.items}>
              {lines.map((line) => (
                <li key={`${line.productId}-${line.size}`} className={styles.item}>
                  <div className={styles.itemImage}>
                    {line.product && <Image src={line.product.image} alt="" fill sizes="56px" />}
                  </div>
                  <div>
                    <strong>{line.product?.name ?? line.productId}</strong>
                    <span className={styles.sub}>Ukuran {line.size} · {line.quantity} × IDR {formatIdr(line.unitPrice)}</span>
                  </div>
                  <strong>IDR {formatIdr(line.unitPrice * line.quantity)}</strong>
                </li>
              ))}
            </ul>
            <dl className={styles.totals}>
              <dt>Subtotal</dt><dd>IDR {formatIdr(subtotal)}</dd>
              {order.promoCode && <><dt>Promo {order.promoCode}</dt><dd>-IDR {formatIdr(order.discount)}</dd></>}
              <dt>Pengiriman ({SHIPPING_LABEL[order.shipping]})</dt><dd>{order.shippingCost ? `IDR ${formatIdr(order.shippingCost)}` : "Gratis"}</dd>
              <dt className={styles.grand}>Total Dibayar</dt><dd className={styles.grand}>IDR {formatIdr(order.total)}</dd>
            </dl>
          </section>

          <section className={styles.panel} aria-labelledby="customer">
            <h2 id="customer">Customer</h2>
            <dl className={styles.facts}>
              <dt>Akun</dt><dd>{order.account.name} · {order.account.email}</dd>
              <dt>Nama penerima</dt><dd>{order.contact.name}</dd>
              <dt>Email</dt><dd>{order.contact.email}</dd>
              <dt>Telepon/WhatsApp</dt><dd>{order.contact.phone}</dd>
              <dt>Faktur pajak</dt><dd>{order.contact.taxInvoice ? "Ya" : "Tidak"}</dd>
            </dl>
          </section>

          <section className={styles.panel} aria-labelledby="pengiriman">
            <h2 id="pengiriman">Pengiriman dan Pembayaran</h2>
            <dl className={styles.facts}>
              <dt>Tipe</dt><dd>{SHIPPING_LABEL[order.shipping]}</dd>
              {order.address ? (
                <>
                  <dt>Alamat</dt><dd>{order.address.street}</dd>
                  <dt>Kecamatan</dt><dd>{order.address.district}</dd>
                  <dt>Kota/Kabupaten</dt><dd>{order.address.city}</dd>
                  <dt>Provinsi</dt><dd>{order.address.province}</dd>
                  <dt>Kode Pos</dt><dd>{order.address.postalCode}</dd>
                  <dt>Catatan kurir</dt><dd>{order.address.note || "-"}</dd>
                </>
              ) : (
                <><dt>Alamat</dt><dd>Diambil di Toko Semarang</dd></>
              )}
              {order.courier && <><dt>Kurir</dt><dd>{order.courier}</dd><dt>No. resi</dt><dd>{order.trackingNumber}</dd></>}
              <dt>Dibayar</dt><dd>{formatDateTime(order.createdAt)}</dd>
              <dt>Metode</dt><dd><PaymentLogo id={order.payment as PaymentId} /></dd>
            </dl>
          </section>

          <section className={styles.panel} aria-labelledby="riwayat">
            <h2 id="riwayat">Riwayat Status</h2>
            <ol className={styles.timeline}>
              {order.events.map((event) => (
                <li key={`${event.createdAt}-${event.status}`}>
                  <span className={styles.status} data-tone={statusTone(event.status)}>{event.status}</span>
                  <span className={styles.sub}>
                    {formatDateTime(event.createdAt)} · {event.actorName ?? "Customer"}{event.note ? ` · ${event.note}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <OrderActions order={order} access={access} onChanged={onChanged} />
      </div>
    </div>
  );
}

function OrderActions({ order, access, onChanged }: Readonly<{ order: AdminOrder; access: StaffAccess; onChanged: (order: AdminOrder) => void }>) {
  const next = nextStatus(order.shipping, order.status);
  const mayAdvance = Boolean(next) && can(access, "orders.update_status") && (!next || !needsTracking(next) || can(access, "orders.edit_tracking"));
  const mayCancel = canCancel(order.status) && can(access, "orders.cancel");
  const mayEditTracking = order.status === "Dikirim" && can(access, "orders.edit_tracking");

  const [courier, setCourier] = useState(order.courier ?? "");
  const [tracking, setTracking] = useState(order.trackingNumber ?? "");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (url: string, method: string, body: object) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return setError(data.error ?? "Perubahan gagal disimpan. Coba lagi.");
      setConfirmCancel(false);
      onChanged(data.order);
    } catch {
      setError("Perubahan gagal disimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  const changeStatus = (to: OrderStatus) =>
    send(`/api/admin/orders/${encodeURIComponent(order.id)}/status`, "POST", { from: order.status, to, courier, trackingNumber: tracking });

  const finished = !next && !mayCancel && !mayEditTracking;

  return (
    <aside className={`${styles.panel} ${styles.actions}`} aria-labelledby="tindakan">
      <h2 id="tindakan">Tindakan</h2>

      {finished && <p className={styles.muted}>{order.status === "Dibatalkan" ? "Pesanan ini sudah dibatalkan." : "Pesanan ini sudah selesai."}</p>}
      {next && !mayAdvance && !mayCancel && (
        <p className={styles.muted}>Langkah berikutnya: {next}. Role Anda tidak bisa mengubah status pesanan.</p>
      )}

      {(mayAdvance && next && needsTracking(next)) || mayEditTracking ? (
        <>
          <div className={styles.field}>
            <label htmlFor="courier">Kurir</label>
            <input id="courier" value={courier} maxLength={60} placeholder="Contoh: JNE" onChange={(e) => setCourier(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="tracking">Nomor resi</label>
            <input id="tracking" value={tracking} maxLength={60} onChange={(e) => setTracking(e.target.value)} />
          </div>
        </>
      ) : null}

      {mayAdvance && next && (
        <button type="button" className={styles.button} disabled={busy} onClick={() => void changeStatus(next)}>
          {busy ? "Menyimpan..." : STEP_LABEL[next]}
        </button>
      )}
      {mayEditTracking && (
        <button
          type="button"
          className={styles.buttonSecondary}
          disabled={busy || (courier === order.courier && tracking === order.trackingNumber)}
          onClick={() => void send(`/api/admin/orders/${encodeURIComponent(order.id)}/tracking`, "PUT", { courier, trackingNumber: tracking })}
        >
          Simpan perubahan resi
        </button>
      )}

      {mayCancel && !confirmCancel && (
        <button type="button" className={styles.linkButton} disabled={busy} onClick={() => setConfirmCancel(true)}>
          Batalkan pesanan
        </button>
      )}
      {mayCancel && confirmCancel && (
        <fieldset className={styles.stack} aria-label="Konfirmasi pembatalan">
          <p>Batalkan pesanan {order.id}? Customer akan melihat status Dibatalkan.</p>
          <div className={styles.buttonRow}>
            <button type="button" className={styles.buttonDanger} disabled={busy} onClick={() => void changeStatus("Dibatalkan")}>
              {busy ? "Menyimpan..." : "Ya, batalkan"}
            </button>
            <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setConfirmCancel(false)}>
              Jangan batalkan
            </button>
          </div>
        </fieldset>
      )}

      {error && <p className={styles.error} role="alert">{error}</p>}
    </aside>
  );
}
