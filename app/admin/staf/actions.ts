"use server";

import * as staff from "@/lib/admin-staff";
import type { StaffAccess } from "@/lib/permissions";
import { requireStaff } from "@/lib/staff";

// Staff and role mutations. Each checks staff.manage on the server; the Owner-only rules
// live in lib/admin-staff.ts so no caller can skip them.

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: (actor: { id: string; access: StaffAccess }) => Promise<T>): Promise<ActionResult<T>> {
  const session = await requireStaff("staff.manage");
  if (session instanceof Response) return { ok: false, error: session.status === 401 ? "Sesi berakhir. Masuk lagi." : "Role Anda tidak punya izin untuk ini." };
  try {
    return { ok: true, data: await fn({ id: session.user.id, access: session.access }) };
  } catch (error) {
    if (error instanceof staff.StaffInputError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Perubahan gagal disimpan. Coba lagi." };
  }
}

export async function addStaffAction(email: string, roleId: string) {
  return run((actor) => staff.addStaff(actor, email, roleId).then(() => null));
}
export async function changeRoleAction(userId: string, roleId: string) {
  return run((actor) => staff.changeRole(actor, userId, roleId).then(() => null));
}
export async function removeStaffAction(userId: string) {
  return run((actor) => staff.removeStaff(actor, userId).then(() => null));
}
export async function createRoleAction(input: { name: string; description: string; permissions: string[] }) {
  return run(() => staff.createRole(input));
}
export async function updateRoleAction(id: string, input: { name: string; description: string; permissions: string[] }) {
  return run(() => staff.updateRole(id, input).then(() => null));
}
export async function deleteRoleAction(id: string) {
  return run(() => staff.deleteRole(id).then(() => null));
}
