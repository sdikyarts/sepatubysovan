"use client";

import { useEffect, useState, type ReactNode } from "react";
import { openAfterAuth } from "@/lib/after-auth";
import { authClient } from "@/lib/auth/client";
import { authFailure } from "@/lib/auth/request";
import type { Address } from "@/lib/orders";
import type { Profile } from "@/lib/profile";
import { useProfile } from "@/lib/use-profile";
import { AddressFields, blankAddress, Field } from "../components/Field";
import { AddressList } from "./ui";
import styles from "../account.module.css";

// Name and email belong to Neon Auth; phone and address are in customer_profiles.

export function Greeting() {
  const { data: session } = authClient.useSession();
  return <p>Halo{session?.user ? `, ${session.user.name}` : ""}! Kelola data akun dan alamat Anda di sini.</p>;
}

/** Saves one part of the profile. Returns an error message, or null when saved. */
async function putProfile(body: { phone: string } | { address: Address }): Promise<{ error: string } | { saved: Partial<Profile> }> {
  try {
    const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    return response.ok ? { saved: data } : { error: data.error ?? "Perubahan gagal disimpan. Coba lagi." };
  } catch {
    return { error: "Koneksi terputus. Coba simpan lagi." };
  }
}

/** Heading with an Edit button. `onEdit` is left out while editing, or when there's nothing to edit. */
function EditableSection({ title, onEdit, children }: Readonly<{ title: string; onEdit?: () => void; children: ReactNode }>) {
  return (
    <section className={styles.block} aria-label={title}>
      <div className={styles.blockHeader}>
        <h2>{title}</h2>
        {onEdit && <button type="button" className={styles.editButton} aria-label={`Edit ${title}`} onClick={onEdit}>Edit</button>}
      </div>
      {children}
    </section>
  );
}

function EditForm({ onSave, onClose, children }: Readonly<{ onSave: () => Promise<string | null>; onClose: () => void; children: ReactNode }>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className={styles.editForm}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        const problem = await onSave();
        setBusy(false);
        if (problem) setError(problem);
        else onClose();
      }}
    >
      {children}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</button>
        <button type="button" className={styles.secondary} disabled={busy} onClick={onClose}>Batal</button>
      </div>
    </form>
  );
}

function ContactForm({ name: initialName, phone: initialPhone, onSaved, onClose }: Readonly<{
  name: string;
  phone: string;
  onSaved: (change: Partial<Profile>) => void;
  onClose: () => void;
}>) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  async function save() {
    // Phone first: the server checks it, so a bad number stops before the name changes.
    const result = await putProfile({ phone });
    if ("error" in result) return result.error;
    onSaved(result.saved);
    if (name.trim() === initialName) return null;
    const error = await authFailure(authClient.updateUser({ name: name.trim() }));
    return error ? "Nomor telepon tersimpan, tapi nama gagal diubah. Coba simpan lagi." : null;
  }
  return (
    <EditForm onSave={save} onClose={onClose}>
      <Field label="Nama Customer" required maxLength={80} pattern=".*\S.*" title="Nama tidak boleh kosong" autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Nomor Telepon/WhatsApp" required type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <p className={styles.hint}>Email dipakai untuk login, jadi tidak bisa diubah di sini.</p>
    </EditForm>
  );
}

function AddressForm({ initial, onSaved, onClose }: Readonly<{ initial: Address; onSaved: (change: Partial<Profile>) => void; onClose: () => void }>) {
  const [address, setAddress] = useState(initial);
  return (
    <EditForm
      onClose={onClose}
      onSave={async () => {
        const result = await putProfile({ address });
        if ("error" in result) return result.error;
        onSaved(result.saved);
        return null;
      }}
    >
      <AddressFields value={address} onChange={setAddress} />
      <p className={styles.hint}>Alamat ini terisi otomatis saat checkout. Pesanan yang sudah dibuat tidak berubah.</p>
    </EditForm>
  );
}

/** Detail Kontak and Alamat Pengiriman on the profile page. */
export function ProfileSections() {
  const { user, profile, status, retry, patch } = useProfile();
  const [editingContact, setEditingContact] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  if (status === "loading") return <p aria-busy="true">Memuat data akun...</p>;
  if (status === "failed") {
    return (
      <div className={styles.empty} role="alert">
        <p>Nomor telepon dan alamat gagal dimuat.</p>
        <button type="button" className={styles.primary} onClick={retry}>Coba lagi</button>
      </div>
    );
  }
  const phone = profile?.phone ?? "";
  const address = profile?.address ?? null;
  return (
    <>
      <EditableSection title="Detail Kontak" onEdit={user && !editingContact ? () => setEditingContact(true) : undefined}>
        {editingContact ? (
          <ContactForm name={user?.name ?? ""} phone={phone} onSaved={patch} onClose={() => setEditingContact(false)} />
        ) : (
          <dl className={styles.details}>
            <dt>Nama Customer</dt><dd>{user?.name ?? "-"}</dd>
            <dt>Email</dt><dd>{user?.email ?? "-"}</dd>
            <dt>Nomor Telepon/WhatsApp</dt><dd>{phone || "-"}</dd>
          </dl>
        )}
      </EditableSection>
      <EditableSection title="Alamat Pengiriman" onEdit={user && !editingAddress ? () => setEditingAddress(true) : undefined}>
        {editingAddress && <AddressForm initial={address ?? blankAddress} onSaved={patch} onClose={() => setEditingAddress(false)} />}
        {!editingAddress && address && <AddressList address={address} />}
        {!editingAddress && !address && <p>Belum ada alamat. Pilih Edit untuk menambahkannya, supaya checkout lebih cepat.</p>}
      </EditableSection>
    </>
  );
}

/** Shown only to staff accounts: a way into the admin area. */
export function AdminLink() {
  const { data: session } = authClient.useSession();
  const userId = session?.user.id;
  const [isStaff, setIsStaff] = useState(false);
  useEffect(() => {
    if (!userId) return;
    fetch("/api/admin/me").then((r) => setIsStaff(r.ok)).catch(() => {});
  }, [userId]);
  if (!isStaff) return null;
  return <a href="/admin" className={styles.primary}>Buka Area Admin</a>;
}

export function SignOutButton() {
  return (
    <button type="button" className={styles.secondary} onClick={async () => {
      await authClient.signOut();
      openAfterAuth("/");
    }}>
      Keluar
    </button>
  );
}
