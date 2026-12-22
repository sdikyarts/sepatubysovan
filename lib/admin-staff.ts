import "server-only";
import { isEmail } from "@/lib/email";
import { db } from "@/lib/db";
import { ALL_PERMISSIONS, type Permission, type StaffAccess } from "@/lib/permissions";
import { slugify } from "@/lib/admin-products";

// Staff and role management (staff.manage). Rules enforced here, not only in the UI:
//   - the shop always keeps at least one Owner;
//   - only an Owner can give or take the Owner role;
//   - the Owner role itself can't be edited or deleted;
//   - a role in use can't be deleted.

export class StaffInputError extends Error {}

export type StaffMember = { userId: string; name: string; email: string; roleId: string; roleName: string; isOwner: boolean; addedBy: string | null; createdAt: string };
export type Role = { id: string; name: string; description: string; permissions: Permission[]; isOwner: boolean; memberCount: number };

type Actor = { id: string; access: StaffAccess };

export async function listStaff(): Promise<StaffMember[]> {
  const { rows } = await db.query(
    `select s.user_id, u.name, u.email, r.id as role_id, r.name as role_name, r.is_owner, a.name as added_by, s.created_at
     from staff_members s
     join roles r on r.id = s.role_id
     left join neon_auth."user" u on u.id::text = s.user_id
     left join neon_auth."user" a on a.id::text = s.added_by
     order by r.is_owner desc, r.name, u.name`,
  );
  return rows.map((r) => ({
    userId: r.user_id, name: r.name ?? "(akun dihapus)", email: r.email ?? "-", roleId: r.role_id, roleName: r.role_name,
    isOwner: r.is_owner, addedBy: r.added_by, createdAt: r.created_at.toISOString(),
  }));
}

export async function listRoles(): Promise<Role[]> {
  const { rows } = await db.query(
    `select r.id, r.name, r.description, r.permissions, r.is_owner, count(s.user_id)::int as member_count
     from roles r left join staff_members s on s.role_id = r.id
     group by r.id order by r.is_owner desc, r.name`,
  );
  const known = new Set<string>(ALL_PERMISSIONS);
  return rows.map((r) => ({
    id: r.id, name: r.name, description: r.description, isOwner: r.is_owner, memberCount: r.member_count,
    permissions: r.is_owner ? ALL_PERMISSIONS : r.permissions.filter((p: string) => known.has(p)),
  }));
}

async function roleById(id: string) {
  const { rows } = await db.query<{ id: string; is_owner: boolean }>("select id, is_owner from roles where id = $1", [id]);
  return rows[0] ?? null;
}

async function ownerCount(client: { query: typeof db.query } = db) {
  const { rows } = await client.query<{ n: number }>("select count(*)::int as n from staff_members s join roles r on r.id = s.role_id where r.is_owner");
  return rows[0].n;
}

/** Gives an existing (registered) account a role. Re-adding someone changes their role. */
export async function addStaff(actor: Actor, emailInput: string, roleId: string) {
  const email = emailInput.trim().toLowerCase();
  if (!isEmail(email)) throw new StaffInputError("Masukkan email yang valid.");
  const role = await roleById(roleId);
  if (!role) throw new StaffInputError("Pilih role.");
  if (role.is_owner && !actor.access.isOwner) throw new StaffInputError("Hanya Owner yang bisa memberi role Owner.");
  const { rows } = await db.query<{ id: string }>(`select id::text from neon_auth."user" where lower(email) = $1`, [email]);
  if (!rows[0]) throw new StaffInputError("Belum ada akun dengan email ini. Minta orangnya daftar di toko dulu, lalu tambahkan lagi.");
  const existing = await db.query<{ role_id: string }>("select role_id from staff_members where user_id = $1", [rows[0].id]);
  if (existing.rows[0]) throw new StaffInputError("Akun ini sudah staf. Ubah role-nya di daftar staf.");
  await db.query("insert into staff_members (user_id, role_id, added_by) values ($1, $2, $3)", [rows[0].id, roleId, actor.id]);
}

export async function changeRole(actor: Actor, userId: string, roleId: string) {
  const [role, current] = await Promise.all([
    roleById(roleId),
    db.query<{ is_owner: boolean }>("select r.is_owner from staff_members s join roles r on r.id = s.role_id where s.user_id = $1", [userId]),
  ]);
  if (!role) throw new StaffInputError("Pilih role.");
  if (!current.rows[0]) throw new StaffInputError("Staf tidak ditemukan.");
  const wasOwner = current.rows[0].is_owner;
  if ((role.is_owner || wasOwner) && !actor.access.isOwner) throw new StaffInputError("Hanya Owner yang bisa memberi atau mencabut role Owner.");
  if (wasOwner && !role.is_owner && (await ownerCount()) <= 1) throw new StaffInputError("Toko harus punya minimal satu Owner. Jadikan staf lain Owner dulu.");
  await db.query("update staff_members set role_id = $2, added_by = $3 where user_id = $1", [userId, roleId, actor.id]);
}

export async function removeStaff(actor: Actor, userId: string) {
  const current = await db.query<{ is_owner: boolean }>("select r.is_owner from staff_members s join roles r on r.id = s.role_id where s.user_id = $1", [userId]);
  if (!current.rows[0]) throw new StaffInputError("Staf tidak ditemukan.");
  if (current.rows[0].is_owner) {
    if (!actor.access.isOwner) throw new StaffInputError("Hanya Owner yang bisa mencabut akses Owner.");
    if ((await ownerCount()) <= 1) throw new StaffInputError("Toko harus punya minimal satu Owner. Jadikan staf lain Owner dulu.");
  }
  await db.query("delete from staff_members where user_id = $1", [userId]);
}

function cleanRole(input: { name?: string; description?: string; permissions?: unknown }) {
  const name = String(input.name ?? "").trim();
  const description = String(input.description ?? "").trim();
  const known = new Set<string>(ALL_PERMISSIONS);
  const permissions = [...new Set((Array.isArray(input.permissions) ? input.permissions : []).map(String))];
  if (!name || name.length > 40) throw new StaffInputError("Nama role wajib diisi (maks. 40 karakter).");
  if (description.length > 160) throw new StaffInputError("Deskripsi maks. 160 karakter.");
  if (!permissions.length) throw new StaffInputError("Pilih minimal satu izin.");
  if (permissions.some((p) => !known.has(p))) throw new StaffInputError("Izin tidak dikenal.");
  return { name, description, permissions };
}

export async function createRole(input: { name?: string; description?: string; permissions?: unknown }) {
  const r = cleanRole(input);
  const base = slugify(r.name) || "role";
  let id = base;
  // First free id: base, then base-2, base-3, ...
  let n = 2;
  while (await roleById(id)) {
    id = `${base}-${n}`;
    n++;
  }
  const clash = await db.query("select 1 from roles where lower(name) = lower($1)", [r.name]);
  if (clash.rowCount) throw new StaffInputError("Sudah ada role dengan nama ini.");
  await db.query("insert into roles (id, name, description, permissions) values ($1, $2, $3, $4)", [id, r.name, r.description, r.permissions]);
  return id;
}

export async function updateRole(id: string, input: { name?: string; description?: string; permissions?: unknown }) {
  const role = await roleById(id);
  if (!role) throw new StaffInputError("Role tidak ditemukan.");
  if (role.is_owner) throw new StaffInputError("Role Owner selalu punya semua izin dan tidak bisa diubah.");
  const r = cleanRole(input);
  const clash = await db.query("select 1 from roles where lower(name) = lower($1) and id <> $2", [r.name, id]);
  if (clash.rowCount) throw new StaffInputError("Sudah ada role dengan nama ini.");
  await db.query("update roles set name = $2, description = $3, permissions = $4 where id = $1", [id, r.name, r.description, r.permissions]);
}

export async function deleteRole(id: string) {
  const role = await roleById(id);
  if (!role) throw new StaffInputError("Role tidak ditemukan.");
  if (role.is_owner) throw new StaffInputError("Role Owner tidak bisa dihapus.");
  const used = await db.query<{ n: number }>("select count(*)::int as n from staff_members where role_id = $1", [id]);
  if (used.rows[0].n) throw new StaffInputError(`Role ini masih dipakai ${used.rows[0].n} staf. Pindahkan mereka ke role lain dulu.`);
  await db.query("delete from roles where id = $1", [id]);
}
