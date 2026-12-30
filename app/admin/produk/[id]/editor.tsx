"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminProduct } from "@/lib/admin-products";
import { productHref } from "@/lib/products";
import { bySize } from "@/lib/sizes";
import { presignPhotoAction, setImagesAction, setVisibleAction, updateDetailsAction, updateStockAction } from "../actions";
import { DetailForm } from "../detail-form";
import styles from "../../admin.module.css";

type Can = { edit: boolean; stock: boolean; photos: boolean; visibility: boolean };

// EU sizes offered as quick toggles; anything else can be typed in.
const COMMON_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"];

export function ProductEditor({ product, can }: Readonly<{ product: AdminProduct; can: Can }>) {
  const router = useRouter();
  return (
    <div className={styles.stack}>
      <Link href="/admin/produk" className={styles.back}>Kembali ke daftar produk</Link>
      <div className={styles.headline}>
        <h1>{product.name}</h1>
        <span className={styles.status} data-tone={product.visible ? "moving" : "cancelled"}>{product.visible ? "Tampil di toko" : "Tersembunyi"}</span>
        {product.visible && <Link href={productHref(product)} className={styles.back} target="_blank">Lihat di toko</Link>}
        {can.edit && <Link href={`/admin/produk/baru?dari=${encodeURIComponent(product.id)}`} className={styles.back}>Duplikat produk</Link>}
      </div>

      <div className={styles.detail}>
        <div className={styles.stack}>
          <section className={styles.panel} aria-labelledby="detail">
            <h2 id="detail">Detail</h2>
            {!can.edit && <p className={styles.hint}>Role Anda hanya bisa melihat bagian ini.</p>}
            <DetailForm
              initial={{ name: product.name, brand: product.brand, gender: product.gender, price: product.price, oldPrice: product.oldPrice, details: product.details ?? [] }}
              submitLabel="Simpan detail"
              disabled={!can.edit}
              onSubmit={async (input) => {
                const result = await updateDetailsAction(product.id, input);
                if (result.ok) router.refresh();
                return result.ok ? null : result.error;
              }}
            />
          </section>

          <PhotosPanel product={product} enabled={can.photos} onSaved={() => router.refresh()} />
        </div>

        <div className={styles.stack}>
          <VisibilityPanel product={product} enabled={can.visibility} onSaved={() => router.refresh()} />
          <StockPanel product={product} enabled={can.stock} onSaved={() => router.refresh()} />
        </div>
      </div>
    </div>
  );
}

function useSave() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const save = async (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, success = "Tersimpan.") => {
    setBusy(true);
    setMessage(null);
    const result = await fn();
    setBusy(false);
    setMessage(result.ok ? { kind: "success", text: success } : { kind: "error", text: result.error });
    return result.ok;
  };
  const view = message && (
    (message.kind === "error" ? <p className={styles.error} role="alert">{message.text}</p> : <output className={styles.success}>{message.text}</output>)
  );
  return { busy, save, view, setMessage };
}

function VisibilityPanel({ product, enabled, onSaved }: Readonly<{ product: AdminProduct; enabled: boolean; onSaved: () => void }>) {
  const { busy, save, view } = useSave();
  return (
    <section className={styles.panel} aria-labelledby="tampilan">
      <h2 id="tampilan">Tampilan di Toko</h2>
      <button type="button" className={styles.switch} aria-pressed={product.visible} disabled={!enabled || busy}
        onClick={async () => { if (await save(() => setVisibleAction(product.id, !product.visible))) onSaved(); }}>
        {product.visible ? "Tampil" : "Tersembunyi"}
      </button>
      <p className={styles.hint}>
        {product.images.length ? "Produk tersembunyi tidak bisa dilihat atau dibeli customer." : "Tambahkan minimal satu foto sebelum menampilkan produk."}
      </p>
      {!enabled && <p className={styles.hint}>Role Anda tidak bisa mengubah tampilan produk.</p>}
      {view}
    </section>
  );
}

function StockPanel({ product, enabled, onSaved }: Readonly<{ product: AdminProduct; enabled: boolean; onSaved: () => void }>) {
  const [sizes, setSizes] = useState(product.sizes);
  const [soldOut, setSoldOut] = useState(product.soldOut ?? []);
  const [custom, setCustom] = useState("");
  const { busy, save, view } = useSave();
  const options = [...new Set([...COMMON_SIZES, ...sizes])].sort(bySize);
  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  // Adds the typed size (if any) and always clears the field.
  const addCustomSize = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = custom.trim();
    if (v) {
      setSizes((l) => [...new Set([...l, v])].sort(bySize));
    }
    setCustom("");
  };
  const changed = sizes.join() !== product.sizes.join() || [...soldOut].sort(bySize).join() !== [...(product.soldOut ?? [])].sort(bySize).join();

  return (
    <section className={styles.panel} aria-labelledby="stok">
      <h2 id="stok">Ukuran dan Stok</h2>
      <div className={styles.field}>
        <span id="sizes-label" className={styles.labelText}>Ukuran dijual (EU)</span>
        <fieldset className={styles.chips} aria-labelledby="sizes-label">
          {options.map((s) => (
            <button key={s} type="button" className={styles.chip} aria-pressed={sizes.includes(s)} disabled={!enabled || busy}
              onClick={() => { setSizes((l) => toggle(l, s).sort(bySize)); setSoldOut((l) => l.filter((v) => v !== s)); }}>
              {s}
            </button>
          ))}
        </fieldset>
      </div>
      {enabled && (
        <form className={styles.search} onSubmit={addCustomSize}>
          <label htmlFor="custom-size" className={styles.searchLabel}>Ukuran lain</label>
          <input id="custom-size" value={custom} placeholder="42 2/3" className={styles.smallInput} onChange={(e) => setCustom(e.target.value)} />
          <button type="submit" className={`${styles.buttonSecondary} ${styles.alignStart}`}>Tambah</button>
        </form>
      )}
      <div className={styles.field}>
        <span id="soldout-label" className={styles.labelText}>Ukuran habis</span>
        <span className={styles.hint}>Ukuran habis tetap tampil tapi tidak bisa dibeli.</span>
        <fieldset className={styles.chips} aria-labelledby="soldout-label">
          {sizes.map((s) => (
            <button key={s} type="button" className={styles.chip} data-soldout={soldOut.includes(s)} aria-pressed={soldOut.includes(s)}
              aria-label={`Ukuran ${s} ${soldOut.includes(s) ? "habis" : "tersedia"}`} disabled={!enabled || busy}
              onClick={() => setSoldOut((l) => toggle(l, s))}>
              {s}
            </button>
          ))}
        </fieldset>
      </div>
      {enabled && (
        <button type="button" className={`${styles.button} ${styles.alignStart}`} disabled={busy || !changed}
          onClick={async () => { if (await save(() => updateStockAction(product.id, sizes, soldOut))) onSaved(); }}>
          {busy ? "Menyimpan..." : "Simpan ukuran"}
        </button>
      )}
      {!enabled && <p className={styles.hint}>Role Anda hanya bisa melihat bagian ini.</p>}
      {view}
    </section>
  );
}

function PhotosPanel({ product, enabled, onSaved }: Readonly<{ product: AdminProduct; enabled: boolean; onSaved: () => void }>) {
  const { busy, save, view, setMessage } = useSave();
  const [uploading, setUploading] = useState(false);
  const images = product.images;
  const setImages = async (next: string[], success?: string) => {
    if (await save(() => setImagesAction(product.id, next), success)) onSaved();
  };
  const move = (from: number, to: number) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  };

  const upload = async (file: File) => {
    setUploading(true);
    setMessage(null);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran foto maksimal 5 MB.");
      const signed = await presignPhotoAction(product.id, file.type);
      if (!signed.ok) throw new Error(signed.error);
      const form = new FormData();
      for (const [key, value] of Object.entries(signed.data.fields)) form.append(key, value);
      form.append("file", file);
      const response = await fetch(signed.data.url, { method: "POST", body: form });
      if (!response.ok) throw new Error("Unggah foto gagal. Pastikan JPEG, PNG, atau WebP maks. 5 MB.");
      await setImages([...images, signed.data.publicUrl], "Foto ditambahkan.");
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Unggah foto gagal." });
    } finally {
      setUploading(false);
    }
  };

  const locked = !enabled || busy || uploading;
  return (
    <section className={styles.panel} aria-labelledby="foto">
      <h2 id="foto">Foto</h2>
      {images.length ? (
        <ol className={styles.photos}>
          {images.map((src, i) => (
            <li key={src} className={styles.photo}>
              <div className={styles.photoFrame}><Image src={src} alt={`Foto ${i + 1} ${product.name}`} fill sizes="148px" /></div>
              {i === 0 ? <span className={styles.mainLabel}>Foto utama</span> : (
                <button type="button" className={`${styles.linkButton} ${styles.linkNavy}`} disabled={locked} onClick={() => setImages(move(i, 0), "Foto utama diganti.")}>
                  Jadikan utama
                </button>
              )}
              <div className={styles.rowActions}>
                <button type="button" className={styles.iconButton} aria-label={`Geser foto ${i + 1} ke kiri`} disabled={locked || i === 0} onClick={() => setImages(move(i, i - 1))}>←</button>
                <button type="button" className={styles.iconButton} aria-label={`Geser foto ${i + 1} ke kanan`} disabled={locked || i === images.length - 1} onClick={() => setImages(move(i, i + 1))}>→</button>
                <button type="button" className={styles.iconButton} aria-label={`Hapus foto ${i + 1}`} disabled={locked} onClick={() => setImages(images.filter((_, j) => j !== i), "Foto dihapus.")}>×</button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.hint}>Belum ada foto. Produk tanpa foto tidak bisa ditampilkan di toko.</p>
      )}
      {enabled ? (
        <div className={styles.field}>
          <label htmlFor="photo-upload">Tambah foto</label>
          <input id="photo-upload" type="file" accept="image/jpeg,image/png,image/webp" className={styles.fileInput} disabled={locked}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
          <span className={styles.hint}>{uploading ? "Mengunggah..." : "JPEG, PNG, atau WebP, maks. 5 MB. Foto pertama jadi foto utama."}</span>
        </div>
      ) : (
        <p className={styles.hint}>Role Anda hanya bisa melihat bagian ini.</p>
      )}
      {view}
    </section>
  );
}
