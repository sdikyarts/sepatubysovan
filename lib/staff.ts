import "server-only";
import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { ALL_PERMISSIONS, can, type Permission, type StaffAccess } from "@/lib/permissions";

/** The user's staff role and permissions, or null for a customer. Always read fresh from Postgres. */
export async function getStaffAccess(userId: string): Promise<StaffAccess | null> {
  const { rows } = await db.query<{ role_id: string; name: string; is_owner: boolean; permissions: string[] }>(
    `select r.id as role_id, r.name, r.is_owner, r.permissions
     from staff_members s join roles r on r.id = s.role_id
     where s.user_id = $1`,
    [userId],
  );
  const row = rows[0];
  if (!row) return null;
  const known = new Set<string>(ALL_PERMISSIONS);
  return {
    roleId: row.role_id,
    roleName: row.name,
    isOwner: row.is_owner,
    permissions: row.is_owner ? ALL_PERMISSIONS : (row.permissions.filter((p) => known.has(p)) as Permission[]),
  };
}

export type StaffSession = { user: { id: string; name: string; email: string }; access: StaffAccess };

/** Signed-in staff member, or null (signed out or a customer). */
export async function getStaffSession(): Promise<StaffSession | null> {
  return (await readStaff()).staff;
}

/** One session lookup per request (the auth service is a network round trip). */
async function readStaff(): Promise<{ signedIn: boolean; staff: StaffSession | null }> {
  // Request-time only: never start the auth fetch while Next.js prerenders the admin shell.
  await connection();
  const { data: session } = await auth.getSession();
  if (!session?.user) return { signedIn: false, staff: null };
  const access = await getStaffAccess(session.user.id);
  const user = { id: session.user.id, name: session.user.name, email: session.user.email };
  return { signedIn: true, staff: access ? { user, access } : null };
}

/**
 * For admin API routes: returns the staff session, or a 401/403 Response to return as-is.
 *   const staff = await requireStaff("orders.view"); if (staff instanceof Response) return staff;
 */
export async function requireStaff(permission?: Permission): Promise<StaffSession | Response> {
  const { signedIn, staff } = await readStaff();
  if (!signedIn) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!staff || (permission && !can(staff.access, permission))) return Response.json({ error: "Forbidden" }, { status: 403 });
  return staff;
}
