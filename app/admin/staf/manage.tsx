"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Role, StaffMember } from "@/lib/admin-staff";
import { PERMISSION_GROUPS, PERMISSIONS, type Permission } from "@/lib/permissions";
import { formatDate } from "../pesanan/format";
import { addStaffAction, changeRoleAction, createRoleAction, deleteRoleAction, removeStaffAction, updateRoleAction } from "./actions";
import styles from "../admin.module.css";

type Result = { ok: true } | { ok: false; error: string };

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const run = async (fn: () => Promise<Result>, success: string) => {
    setBusy(true);
    setMessage(null);
    const result = await fn();
    setBusy(false);
    setMessage(result.ok ? { kind: "success", text: success } : { kind: "error", text: result.error });
    if (result.ok) router.refresh();
    return result.ok;
  };
  const view = message && (
    (message.kind === "error" ? <p className={styles.error} role="alert">{message.text}</p> : <output className={styles.success}>{message.text}</output>)
  );
  return { busy, run, view };
}

export function StaffPanel({ members, roles, meId, meIsOwner }: Readonly<{ members: StaffMember[]; roles: Role[]; meId: string; meIsOwner: boolean }>) {
  const { busy, run, view } = useAction();
  const [email, setEmail] = useState("");
  const assignable = roles.filter((r) => meIsOwner || !r.isOwner); // only Owners hand out Owner
  const [roleId, setRoleId] = useState(assignable.find((r) => !r.isOwner)?.id ?? assignable[0]?.id ?? "");
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  return (
    <section className={styles.panel} aria-labelledby="staf">
      <h2 id="staf">Staf ({members.length})</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Nama</th>
            <th scope="col">Role</th>
            <th scope="col">Ditambahkan</th>
            <th scope="col">Akses</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const locked = m.isOwner && !meIsOwner;
            return (
              <tr key={m.userId}>
                <td>{m.name}{m.userId === meId ? " (Anda)" : ""}<span className={styles.sub}>{m.email}</span></td>
                <td>
                  <label htmlFor={`role-${m.userId}`} className={styles.visuallyHidden}>Role {m.name}</label>
                  <select id={`role-${m.userId}`} className={styles.select} value={m.roleId} disabled={busy || locked}
                    onChange={(e) => void run(() => changeRoleAction(m.userId, e.target.value), `Role ${m.name} diubah.`)}>
                    {roles.filter((r) => meIsOwner || !r.isOwner || r.id === m.roleId).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </td>
                <td>{formatDate(m.createdAt)}<span className={styles.sub}>{m.addedBy ? `oleh ${m.addedBy}` : "lewat skrip"}</span></td>
                <td>
                  {confirmRemove === m.userId ? (
                    <fieldset className={styles.buttonRow} aria-label={`Konfirmasi cabut akses ${m.name}`}>
                      <button type="button" className={styles.buttonDanger} disabled={busy}
                        onClick={async () => { if (await run(() => removeStaffAction(m.userId), `Akses ${m.name} dicabut.`)) setConfirmRemove(null); }}>
                        Ya, cabut
                      </button>
                      <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setConfirmRemove(null)}>Batal</button>
                    </fieldset>
                  ) : (
                    <button type="button" className={styles.linkButton} disabled={busy || locked} onClick={() => setConfirmRemove(m.userId)}>
                      Cabut akses
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <form
        className={styles.addRow}
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => addStaffAction(email, roleId), `${email} ditambahkan sebagai staf.`)) setEmail("");
        }}
      >
        <div className={styles.field}>
          <label htmlFor="staff-email">Tambah staf (email akun)</label>
          <input id="staff-email" type="email" value={email} required placeholder="nama@email.com" onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label htmlFor="staff-role">Role</label>
          <select id="staff-role" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            {assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <button type="submit" className={`${styles.button} ${styles.alignEnd}`} disabled={busy}>{busy ? "Menyimpan..." : "Tambah"}</button>
      </form>
      <p className={styles.hint}>Orangnya harus sudah punya akun di toko. Akses langsung berlaku saat mereka membuka area admin.</p>
      {view}
    </section>
  );
}

export function RolesPanel({ roles }: Readonly<{ roles: Role[] }>) {
  const [creating, setCreating] = useState(false);
  return (
    <section className={styles.panel} aria-labelledby="role">
      <div className={styles.headerRow}>
        <h2 id="role">Role ({roles.length})</h2>
        {!creating && <button type="button" className={`${styles.buttonSecondary} ${styles.alignStart}`} onClick={() => setCreating(true)}>Buat role baru</button>}
      </div>
      {creating && <RoleEditor onDone={() => setCreating(false)} />}
      <ul className={styles.roleList}>
        {roles.map((r) => <RoleItem key={r.id} role={r} />)}
      </ul>
    </section>
  );
}

function RoleItem({ role }: Readonly<{ role: Role }>) {
  const [editing, setEditing] = useState(false);
  const { busy, run, view } = useAction();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (editing) return <li className={styles.roleItem}><RoleEditor role={role} onDone={() => setEditing(false)} /></li>;
  return (
    <li className={styles.roleItem}>
      <div className={styles.headerRow}>
        <div>
          <strong>{role.name}</strong>
          <span className={styles.sub}>{role.description || "Tanpa deskripsi"} · {role.memberCount} staf</span>
        </div>
        {role.isOwner ? (
          <span className={styles.hint}>Selalu punya semua izin</span>
        ) : (
          <div className={styles.buttonRow}>
            <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setEditing(true)}>Ubah</button>
            {confirmDelete ? (
              <>
                <button type="button" className={styles.buttonDanger} disabled={busy} onClick={() => void run(() => deleteRoleAction(role.id), `Role ${role.name} dihapus.`)}>Ya, hapus</button>
                <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setConfirmDelete(false)}>Batal</button>
              </>
            ) : (
              <button type="button" className={styles.linkButton} disabled={busy} onClick={() => setConfirmDelete(true)}>Hapus</button>
            )}
          </div>
        )}
      </div>
      <p className={styles.hint}>{role.permissions.map((p) => PERMISSIONS[p]).join(" · ")}</p>
      {view}
    </li>
  );
}

function RoleEditor({ role, onDone }: Readonly<{ role?: Role; onDone: () => void }>) {
  const { busy, run, view } = useAction();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<Permission[]>(role?.permissions ?? []);
  const prefix = role ? `role-${role.id}` : "role-new";
  const idleLabel = role ? "Simpan role" : "Buat role";
  const toggle = (p: Permission) => setPermissions((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  return (
    <form
      className={`${styles.form} ${styles.roleEditor}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const input = { name, description, permissions };
        const ok = role
          ? await run(() => updateRoleAction(role.id, input), `Role ${name} disimpan.`)
          : await run(() => createRoleAction(input), `Role ${name} dibuat.`);
        if (ok) onDone();
      }}
    >
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor={`${prefix}-name`}>Nama role</label>
          <input id={`${prefix}-name`} value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label htmlFor={`${prefix}-desc`}>Deskripsi</label>
          <input id={`${prefix}-desc`} value={description} maxLength={160} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
      <fieldset className={`${styles.fieldset} ${styles.permissionPicker}`}>
        <legend className={styles.labelText}>Izin</legend>
        {PERMISSION_GROUPS.map((group) => (
          <div key={group.title} className={styles.permissionGroup}>
            <span className={styles.labelText}>{group.title}</span>
            {group.permissions.map((p) => (
              <label key={p} className={styles.check}>
                <input type="checkbox" checked={permissions.includes(p)} onChange={() => toggle(p)} />
                {PERMISSIONS[p]}
              </label>
            ))}
          </div>
        ))}
      </fieldset>
      {permissions.includes("staff.manage") && (
        <p className={styles.hint}>Role ini bisa mengatur staf dan role, tapi tetap tidak bisa memberi atau mencabut role Owner.</p>
      )}
      <div className={styles.buttonRow}>
        <button type="submit" className={`${styles.button} ${styles.alignStart}`} disabled={busy}>{busy ? "Menyimpan..." : idleLabel}</button>
        <button type="button" className={`${styles.buttonSecondary} ${styles.alignStart}`} disabled={busy} onClick={onDone}>Batal</button>
      </div>
      {view}
    </form>
  );
}
